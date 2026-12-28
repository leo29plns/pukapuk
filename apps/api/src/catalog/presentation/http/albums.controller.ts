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
  type StreamableFile,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import {
  FilesInterceptor,
  type NodeRequest,
  NodeResponse,
} from "@nestjs/platform-node";
import { InjectDisk, StorageDisk, serveFile } from "@nestjs/storage";
import {
  type AddMediaResult,
  type AlbumArchiveInput,
  type AlbumDetail,
  type AlbumSummary,
  albumArchiveInputSchema,
  type CreateAlbumInput,
  createAlbumInputSchema,
  type UpdateAlbumInput,
  updateAlbumInputSchema,
} from "@pukapuk/contract/catalog";
import { idSchema, isInternalPath } from "@pukapuk/contract/common";
import type { User } from "@pukapuk/contract/identity";
import { z } from "zod";

import { GetFavoriteIds } from "../../../favorites/index.js";
import { CreateAlbum } from "../../application/albums/create-album.js";
import { DeleteAlbum } from "../../application/albums/delete-album.js";
import { GetAlbum } from "../../application/albums/get-album.js";
import { ListAlbums } from "../../application/albums/list-albums.js";
import { UpdateAlbum } from "../../application/albums/update-album.js";
import { AddMedia } from "../../application/media/add-media.js";
import { originalKey } from "../../domain/entities/gallery.js";
import { WorkFiles } from "../../domain/ports/work-files.js";
import { toAlbumDetail, toAlbumSummary, toMedia } from "./catalog.mapper.js";
import { archiveOriginals } from "./originals-archive.js";

const MAX_FILES = 1000;

interface UploadedFile {
  path: string;
}

/** Page to return to when the upload comes from a plain HTML form. */
const returnPathSchema = z
  .string()
  .refine(isInternalPath)
  .optional()
  .catch(undefined);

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
    private readonly workFiles: WorkFiles,
    @InjectDisk("library") private readonly library: StorageDisk,
  ) {}

  @Get()
  list(@CurrentUser() user: User): AlbumSummary[] {
    const favoriteIds = this.getFavoriteIds.execute(user.id);
    return this.listAlbums
      .execute()
      .map((album) => toAlbumSummary(album, favoriteIds));
  }

  @Get(":id")
  detail(
    @Param("id", { schema: idSchema }) id: string,
    @CurrentUser() user: User,
  ): AlbumDetail {
    return toAlbumDetail(
      this.getAlbum.execute(id),
      this.getFavoriteIds.execute(user.id),
    );
  }

  @Post()
  async create(
    @Body({ schema: createAlbumInputSchema }) { title }: CreateAlbumInput,
  ): Promise<AlbumSummary> {
    return toAlbumSummary(await this.createAlbum.execute(title), new Set());
  }

  @Patch(":id")
  async update(
    @Param("id", { schema: idSchema }) id: string,
    @Body({ schema: updateAlbumInputSchema }) input: UpdateAlbumInput,
    @CurrentUser() user: User,
  ): Promise<AlbumDetail> {
    await this.updateAlbum.execute(id, input);
    return this.detail(id, user);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param("id", { schema: idSchema }) id: string): Promise<void> {
    await this.deleteAlbum.execute(id);
  }

  @Post(":id/media")
  @UseInterceptors(FilesInterceptor("file", MAX_FILES))
  async upload(
    @Param("id", { schema: idSchema }) id: string,
    @UploadedFiles() files: UploadedFile[] = [],
    @Body("next", { schema: returnPathSchema }) next: string | undefined,
    @CurrentUser() user: User,
    @Req() request: NodeRequest,
    @Res() response: NodeResponse,
  ): Promise<void> {
    try {
      const [first, ...others] = await this.addFiles(id, files, user);
      if (first === undefined) {
        throw new BadRequestException("At least one file is required");
      }
      if (next !== undefined && request.headers.accept?.includes("text/html")) {
        response.redirect(HttpStatus.SEE_OTHER, next);
        return;
      }
      response
        .status(HttpStatus.ACCEPTED)
        .json(others.length === 0 ? first : [first, ...others]);
    } finally {
      await Promise.all(files.map((file) => this.workFiles.remove(file.path)));
    }
  }

  /** Downloads one original as it is, or several in a zip file. */
  @Post(":id/archive")
  @HttpCode(HttpStatus.OK)
  archive(
    @Param("id", { schema: idSchema }) id: string,
    @Body({ schema: albumArchiveInputSchema }) { mediaId }: AlbumArchiveInput,
    @Req() request: NodeRequest,
    @Res({ passthrough: true }) response: NodeResponse,
  ): StreamableFile | Promise<StreamableFile | undefined> {
    const { album, media } = this.getAlbum.execute(id);
    const chosen = new Set(mediaId);
    const [first, ...others] = media.filter((item) => chosen.has(item.id));
    if (first === undefined) {
      throw new BadRequestException("No medium of this album was chosen");
    }
    return others.length === 0
      ? serveFile(this.library, originalKey(first), {
          req: request,
          res: response,
        })
      : archiveOriginals(this.library, album.title, [first, ...others]);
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
