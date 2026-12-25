import { CurrentUser } from "@nestjs/authentication";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  type StreamableFile,
} from "@nestjs/common";
import { type NodeRequest, NodeResponse } from "@nestjs/platform-node";
import { StorageDisk, serveFile } from "@nestjs/storage";
import { idSchema, type Media, type User } from "@pukapuk/shared";

import { GetFavoriteIds } from "../../favorites/index.js";
import { DeleteMedia } from "../application/delete-media.js";
import { GetMedia } from "../application/get-media.js";
import { GetMediaFile } from "../application/get-media-file.js";
import { RetryMedia } from "../application/retry-media.js";
import type { MediaFileVariant } from "../domain/entities/gallery.js";
import { toMedia } from "./catalog.mapper.js";

@Controller("api/media")
export class MediaController {
  constructor(
    private readonly getMedia: GetMedia,
    private readonly getMediaFile: GetMediaFile,
    private readonly getFavoriteIds: GetFavoriteIds,
    private readonly deleteMedia: DeleteMedia,
    private readonly retryMedia: RetryMedia,
    private readonly derived: StorageDisk,
  ) {}

  @Get(":id")
  detail(
    @Param("id", { schema: idSchema }) id: string,
    @CurrentUser() user: User,
  ): Media {
    return toMedia(
      this.getMedia.execute(id),
      this.getFavoriteIds.execute(user.id),
    );
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param("id", { schema: idSchema }) id: string): Promise<void> {
    await this.deleteMedia.execute(id);
  }

  @Post(":id/retry")
  @HttpCode(HttpStatus.ACCEPTED)
  retry(
    @Param("id", { schema: idSchema }) id: string,
    @CurrentUser() user: User,
  ): Media {
    return toMedia(
      this.retryMedia.execute(id),
      this.getFavoriteIds.execute(user.id),
    );
  }

  @Get(":id/file")
  file(
    @Param("id", { schema: idSchema }) id: string,
    @Req() request: NodeRequest,
    @Res({ passthrough: true }) response: NodeResponse,
  ): Promise<StreamableFile | undefined> {
    return this.serve(id, "file", request, response);
  }

  @Get(":id/thumbnail")
  thumbnail(
    @Param("id", { schema: idSchema }) id: string,
    @Req() request: NodeRequest,
    @Res({ passthrough: true }) response: NodeResponse,
  ): Promise<StreamableFile | undefined> {
    return this.serve(id, "thumbnail", request, response);
  }

  private async serve(
    id: string,
    variant: MediaFileVariant,
    req: NodeRequest,
    res: NodeResponse,
  ): Promise<StreamableFile | undefined> {
    return serveFile(this.derived, this.getMediaFile.execute(id, variant), {
      req,
      res,
      disposition: "inline",
      cacheControl: "private, max-age=86400",
    });
  }
}
