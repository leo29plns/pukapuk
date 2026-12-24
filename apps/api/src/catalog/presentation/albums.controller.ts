import { CurrentUser } from "@nestjs/authentication";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  Res,
  StandardSchemaValidationPipe,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import {
  FilesInterceptor,
  type NodeRequest,
  NodeResponse,
} from "@nestjs/platform-node";
import {
  type AddMediaResult,
  type AlbumDetail,
  type AlbumSummary,
  type CreateAlbumInput,
  createAlbumInputSchema,
  idSchema,
  isInternalPath,
  type UpdateAlbumInput,
  type User,
  updateAlbumInputSchema,
} from "@pukapuk/shared";

import { GetFavoriteIds } from "../../favorites/index.js";
import { AddMedia } from "../application/add-media.js";
import { CreateAlbum } from "../application/create-album.js";
import { DeleteAlbum } from "../application/delete-album.js";
import { GetAlbum } from "../application/get-album.js";
import { ListAlbums } from "../application/list-albums.js";
import { RenameAlbum } from "../application/rename-album.js";
import { SetAlbumCover } from "../application/set-album-cover.js";
import { MediaUploadStorage } from "../domain/ports/media-upload-storage.js";

interface UploadedFile {
  path: string;
}

@Controller("api/albums")
export class AlbumsController {
  constructor(
    private readonly listAlbums: ListAlbums,
    private readonly getAlbum: GetAlbum,
    private readonly getFavoriteIds: GetFavoriteIds,
    private readonly createAlbum: CreateAlbum,
    private readonly renameAlbum: RenameAlbum,
    private readonly setAlbumCover: SetAlbumCover,
    private readonly deleteAlbum: DeleteAlbum,
    private readonly addMedia: AddMedia,
    private readonly uploads: MediaUploadStorage,
  ) {}

  @Get()
  list(@CurrentUser() user: User): AlbumSummary[] {
    return this.listAlbums.execute(this.getFavoriteIds.execute(user.id));
  }

  @Get(":id")
  detail(@Param("id") id: string, @CurrentUser() user: User): AlbumDetail {
    return this.getAlbum.execute(
      this.albumId(id),
      this.getFavoriteIds.execute(user.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body({
      schema: createAlbumInputSchema,
      pipes: [new StandardSchemaValidationPipe()],
    })
    input: CreateAlbumInput,
  ): Promise<AlbumSummary> {
    return (await this.createAlbum.execute(input)) as unknown as AlbumSummary;
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body({
      schema: updateAlbumInputSchema,
      pipes: [new StandardSchemaValidationPipe()],
    })
    input: UpdateAlbumInput,
    @CurrentUser() user: User,
  ): Promise<AlbumDetail> {
    const albumId = this.albumId(id);
    if (input.title !== undefined) {
      await (this.renameAlbum.execute(
        albumId,
        input.title,
      ) as unknown as Promise<void>);
    }
    if (input.coverMediaId !== undefined) {
      await (this.setAlbumCover.execute(
        albumId,
        input.coverMediaId,
      ) as unknown as Promise<void>);
    }
    return this.getAlbum.execute(albumId, this.getFavoriteIds.execute(user.id));
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param("id") id: string): Promise<void> {
    await this.deleteAlbum.execute(this.albumId(id));
  }

  @Post(":id/media")
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FilesInterceptor("file", 1000))
  async upload(
    @Param("id") id: string,
    @UploadedFiles() files: UploadedFile[] | undefined,
    @CurrentUser() user: User,
    @Req() request: NodeRequest,
    @Res() response: NodeResponse,
  ): Promise<void> {
    const albumId = this.albumId(id);
    const uploaded = files ?? [];
    try {
      if (uploaded.length === 0) {
        throw new BadRequestException("At least one file is required");
      }
      const favoriteIds = this.getFavoriteIds.execute(user.id);
      const results: AddMediaResult[] = [];
      for (const file of uploaded) {
        results.push(
          await this.addMedia.execute(albumId, file.path, favoriteIds),
        );
      }
      const result =
        results.length === 1 ? (results[0] as AddMediaResult) : results;
      const body: unknown = request.body;
      if (
        typeof body === "object" &&
        body !== null &&
        "next" in body &&
        typeof body.next === "string" &&
        isInternalPath(body.next) &&
        request.headers.accept?.includes("text/html")
      ) {
        response.redirect(HttpStatus.SEE_OTHER, body.next);
        return;
      }
      response.status(HttpStatus.ACCEPTED).json(result);
    } finally {
      await Promise.all(uploaded.map((file) => this.uploads.remove(file.path)));
    }
  }

  private albumId(id: string): string {
    const result = idSchema.safeParse(id);
    if (!result.success) {
      throw new BadRequestException("Invalid album identifier");
    }
    return result.data;
  }
}
