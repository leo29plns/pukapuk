import { createReadStream } from "node:fs";

import { CurrentUser } from "@nestjs/authentication";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Req,
  Res,
  StreamableFile,
} from "@nestjs/common";
import { type NodeRequest, NodeResponse } from "@nestjs/platform-node";
import type { Media, User } from "@pukapuk/shared";

import { GetFavoriteIds } from "../../favorites/index.js";
import { IdParam } from "../../http/id-param.decorator.js";
import { DeleteMedia } from "../application/delete-media.js";
import { GetMedia } from "../application/get-media.js";
import { GetMediaFile } from "../application/get-media-file.js";
import { RetryMedia } from "../application/retry-media.js";
import type { MediaFile } from "../domain/entities/gallery.js";
import { toMedia } from "./catalog.mapper.js";
import { resolveRange } from "./range.js";

@Controller("api/media")
export class MediaController {
  constructor(
    private readonly getMedia: GetMedia,
    private readonly getMediaFile: GetMediaFile,
    private readonly getFavoriteIds: GetFavoriteIds,
    private readonly deleteMedia: DeleteMedia,
    private readonly retryMedia: RetryMedia,
  ) {}

  @Get(":id")
  detail(@IdParam() id: string, @CurrentUser() user: User): Media {
    return toMedia(
      this.getMedia.execute(id),
      this.getFavoriteIds.execute(user.id),
    );
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@IdParam() id: string): Promise<void> {
    await this.deleteMedia.execute(id);
  }

  @Post(":id/retry")
  @HttpCode(HttpStatus.ACCEPTED)
  retry(@IdParam() id: string, @CurrentUser() user: User): Media {
    return toMedia(
      this.retryMedia.execute(id),
      this.getFavoriteIds.execute(user.id),
    );
  }

  @Get(":id/file")
  async file(
    @IdParam() id: string,
    @Req() request: NodeRequest,
    @Res({ passthrough: true }) response: NodeResponse,
  ): Promise<StreamableFile | undefined> {
    const file = await this.getMediaFile.execute(id, "file");
    return this.send(file, request, response);
  }

  @Get(":id/thumbnail")
  async thumbnail(
    @IdParam() id: string,
    @Req() request: NodeRequest,
    @Res({ passthrough: true }) response: NodeResponse,
  ): Promise<StreamableFile | undefined> {
    const file = await this.getMediaFile.execute(id, "thumbnail");
    return this.send(file, request, response);
  }

  private send(
    file: MediaFile,
    { headers }: NodeRequest,
    response: NodeResponse,
  ): StreamableFile | undefined {
    const etag = `"${file.version}"`;
    response.set({
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=86400",
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    });
    if (headers["if-none-match"]?.includes(etag)) {
      response.status(HttpStatus.NOT_MODIFIED);
      return undefined;
    }

    // A resumed download restarts from zero if the file changed meanwhile.
    const ifRange = headers["if-range"];
    const range =
      ifRange === undefined || ifRange === etag
        ? resolveRange(headers.range, file.size)
        : null;
    if (range === "unsatisfiable") {
      response.set("Content-Range", `bytes */${file.size}`);
      throw new HttpException(
        {
          statusCode: HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE,
          message: "The requested range is not satisfiable",
          error: "Range Not Satisfiable",
        },
        HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE,
      );
    }
    if (range === null) {
      return new StreamableFile(createReadStream(file.path), {
        type: file.contentType,
        length: file.size,
      });
    }
    response.status(HttpStatus.PARTIAL_CONTENT);
    response.set(
      "Content-Range",
      `bytes ${range.start}-${range.end}/${file.size}`,
    );
    return new StreamableFile(createReadStream(file.path, range), {
      type: file.contentType,
      length: range.end - range.start + 1,
    });
  }
}
