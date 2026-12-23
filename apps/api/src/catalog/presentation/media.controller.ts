import { createReadStream } from "node:fs";

import { CurrentUser } from "@nestjs/authentication";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Param,
  Req,
  Res,
  StreamableFile,
} from "@nestjs/common";
import { type NodeRequest, NodeResponse } from "@nestjs/platform-node";
import type { Media, User } from "@pukapuk/shared";

import { GetFavoriteIds } from "../../favorites/index.js";
import { DeleteMedia } from "../application/delete-media.js";
import { GetMedia } from "../application/get-media.js";
import { GetMediaFile } from "../application/get-media-file.js";
import type { MediaFileVariant } from "../domain/entities/gallery.js";
import { InvalidRangeError } from "../domain/range.js";

@Controller("api/media")
export class MediaController {
  constructor(
    private readonly getMedia: GetMedia,
    private readonly getMediaFile: GetMediaFile,
    private readonly getFavoriteIds: GetFavoriteIds,
    private readonly deleteMedia: DeleteMedia,
  ) {}

  @Get(":id")
  detail(@Param("id") id: string, @CurrentUser() user: User): Media {
    return this.getMedia.execute(id, this.getFavoriteIds.execute(user.id));
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param("id") id: string): Promise<void> {
    await this.deleteMedia.execute(id);
  }

  @Get(":id/file")
  file(
    @Param("id") id: string,
    @Req() request: NodeRequest,
    @Res({ passthrough: true }) response: NodeResponse,
  ): Promise<StreamableFile> {
    return this.sendFile(id, "file", request, response);
  }

  @Get(":id/thumbnail")
  thumbnail(
    @Param("id") id: string,
    @Req() request: NodeRequest,
    @Res({ passthrough: true }) response: NodeResponse,
  ): Promise<StreamableFile> {
    return this.sendFile(id, "thumbnail", request, response);
  }

  private async sendFile(
    id: string,
    variant: MediaFileVariant,
    request: NodeRequest,
    response: NodeResponse,
  ): Promise<StreamableFile> {
    try {
      const file = await this.getMediaFile.execute(
        id,
        variant,
        request.headers.range,
      );
      const length =
        file.range === null ? file.size : file.range.end - file.range.start + 1;
      response.status(
        file.range === null ? HttpStatus.OK : HttpStatus.PARTIAL_CONTENT,
      );
      response.set({
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        ...(file.range === null
          ? {}
          : {
              "Content-Range": `bytes ${file.range.start}-${file.range.end}/${file.size}`,
            }),
      });
      return new StreamableFile(
        createReadStream(file.path, file.range === null ? {} : file.range),
        { type: file.contentType, length },
      );
    } catch (error) {
      if (error instanceof InvalidRangeError) {
        response.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE);
        response.set({
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes */${error.size}`,
        });
        throw new HttpException(
          {
            statusCode: HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE,
            message: "The requested range is not satisfiable",
            error: "Range Not Satisfiable",
          },
          HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE,
        );
      }
      throw error;
    }
  }
}
