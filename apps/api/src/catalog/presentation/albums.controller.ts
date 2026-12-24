import { CurrentUser } from "@nestjs/authentication";
import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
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

import { GetFavoriteIds } from "../../favorites/index.js";
import { IdParam } from "../../http/id-param.decorator.js";
import { ValidBody } from "../../http/valid-body.decorator.js";
import { AddMedia } from "../application/add-media.js";
import { CreateAlbum } from "../application/create-album.js";
import { DeleteAlbum } from "../application/delete-album.js";
import { GetAlbum } from "../application/get-album.js";
import { ListAlbums } from "../application/list-albums.js";
import { UpdateAlbum } from "../application/update-album.js";
import { OriginalStorage } from "../domain/ports/original-storage.js";
import { toAlbumDetail, toAlbumSummary, toMedia } from "./catalog.mapper.js";

const MAX_FILES = 1000;

interface UploadedFile {
  path: string;
}

/** Page to return to when the upload comes from a plain HTML form. */
function returnPath(request: NodeRequest): string | null {
  const next = (request.body as { next?: unknown } | undefined)?.next;
  return typeof next === "string" &&
    isInternalPath(next) &&
    request.headers.accept?.includes("text/html")
    ? next
    : null;
}

@Controller("api/albums")
export class AlbumsController {
  constructor(
    private readonly listAlbums: ListAlbums,
    private readonly getAlbum: GetAlbum,
    private readonly getFavoriteIds: GetFavoriteIds,
    private readonly createAlbum: CreateAlbum,
    private readonly updateAlbum: UpdateAlbum,
    private readonly deleteAlbum: DeleteAlbum,
    private readonly addMedia: AddMedia,
    private readonly originals: OriginalStorage,
  ) {}

  @Get()
  list(@CurrentUser() user: User): AlbumSummary[] {
    const favoriteIds = this.getFavoriteIds.execute(user.id);
    return this.listAlbums
      .execute()
      .map((album) => toAlbumSummary(album, favoriteIds));
  }

  @Get(":id")
  detail(@IdParam() id: string, @CurrentUser() user: User): AlbumDetail {
    return toAlbumDetail(
      this.getAlbum.execute(id),
      this.getFavoriteIds.execute(user.id),
    );
  }

  @Post()
  async create(
    @ValidBody(createAlbumInputSchema) { title }: CreateAlbumInput,
  ): Promise<AlbumSummary> {
    return toAlbumSummary(await this.createAlbum.execute(title), new Set());
  }

  @Patch(":id")
  async update(
    @IdParam() id: string,
    @ValidBody(updateAlbumInputSchema) input: UpdateAlbumInput,
    @CurrentUser() user: User,
  ): Promise<AlbumDetail> {
    await this.updateAlbum.execute(id, input);
    return this.detail(id, user);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@IdParam() id: string): Promise<void> {
    await this.deleteAlbum.execute(id);
  }

  @Post(":id/media")
  @UseInterceptors(FilesInterceptor("file", MAX_FILES))
  async upload(
    @IdParam() id: string,
    @UploadedFiles() files: UploadedFile[] = [],
    @CurrentUser() user: User,
    @Req() request: NodeRequest,
    @Res() response: NodeResponse,
  ): Promise<void> {
    try {
      const [first, ...others] = await this.addFiles(id, files, user);
      if (first === undefined) {
        throw new BadRequestException("At least one file is required");
      }
      const next = returnPath(request);
      if (next !== null) {
        response.redirect(HttpStatus.SEE_OTHER, next);
        return;
      }
      response
        .status(HttpStatus.ACCEPTED)
        .json(others.length === 0 ? first : [first, ...others]);
    } finally {
      await Promise.all(files.map((file) => this.originals.remove(file.path)));
    }
  }

  private async addFiles(
    albumId: string,
    files: readonly UploadedFile[],
    user: User,
  ): Promise<AddMediaResult[]> {
    const favoriteIds = this.getFavoriteIds.execute(user.id);
    const results: AddMediaResult[] = [];
    for (const file of files) {
      const { media, duplicate } = await this.addMedia.execute(
        albumId,
        file.path,
      );
      results.push({ media: toMedia(media, favoriteIds), duplicate });
    }
    return results;
  }
}
