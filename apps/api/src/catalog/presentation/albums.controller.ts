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
  isInternalPath,
  type UpdateAlbumInput,
  type User,
  updateAlbumInputSchema,
} from "@pukapuk/shared";

import { GetFavoriteIds, GetFavoritesAlbum } from "../../favorites/index.js";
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
    private readonly getFavoritesAlbum: GetFavoritesAlbum,
    private readonly createAlbum: CreateAlbum,
    private readonly renameAlbum: RenameAlbum,
    private readonly setAlbumCover: SetAlbumCover,
    private readonly deleteAlbum: DeleteAlbum,
    private readonly addMedia: AddMedia,
    private readonly uploads: MediaUploadStorage,
  ) {}

  @Get()
  list(@CurrentUser() user: User): AlbumSummary[] {
    return [
      this.getFavoritesAlbum.summary(user.id),
      ...this.listAlbums.execute(this.getFavoriteIds.execute(user.id)),
    ];
  }

  @Get(":slug")
  detail(@Param("slug") slug: string, @CurrentUser() user: User): AlbumDetail {
    if (slug === "favoris") {
      return this.getFavoritesAlbum.execute(user.id);
    }
    return this.getAlbum.execute(slug, this.getFavoriteIds.execute(user.id));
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

  @Patch(":slug")
  async update(
    @Param("slug") slug: string,
    @Body({
      schema: updateAlbumInputSchema,
      pipes: [new StandardSchemaValidationPipe()],
    })
    input: UpdateAlbumInput,
    @CurrentUser() user: User,
  ): Promise<AlbumDetail> {
    this.rejectVirtualAlbum(slug);
    if (input.title !== undefined) {
      await (this.renameAlbum.execute(
        slug,
        input.title,
      ) as unknown as Promise<void>);
    }
    if (input.coverMediaId !== undefined) {
      await (this.setAlbumCover.execute(
        slug,
        input.coverMediaId,
      ) as unknown as Promise<void>);
    }
    return this.getAlbum.execute(slug, this.getFavoriteIds.execute(user.id));
  }

  @Delete(":slug")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param("slug") slug: string): Promise<void> {
    this.rejectVirtualAlbum(slug);
    await this.deleteAlbum.execute(slug);
  }

  @Post(":slug/media")
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FilesInterceptor("file", 1000))
  async upload(
    @Param("slug") slug: string,
    @UploadedFiles() files: UploadedFile[] | undefined,
    @CurrentUser() user: User,
    @Req() request: NodeRequest,
    @Res() response: NodeResponse,
  ): Promise<void> {
    const uploaded = files ?? [];
    try {
      this.rejectVirtualAlbum(slug);
      if (uploaded.length === 0) {
        throw new BadRequestException("At least one file is required");
      }
      const favoriteIds = this.getFavoriteIds.execute(user.id);
      const results: AddMediaResult[] = [];
      for (const file of uploaded) {
        results.push(await this.addMedia.execute(slug, file.path, favoriteIds));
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

  private rejectVirtualAlbum(slug: string): void {
    if (slug === "favoris") {
      throw new BadRequestException("The favorites album is virtual");
    }
  }
}
