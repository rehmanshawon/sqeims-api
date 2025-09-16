import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { paginate, Paginated, PaginateQuery } from "nestjs-paginate";
import { Repository, DeleteResult } from "typeorm";
import * as fs from "fs";
import * as mime from "mime-types";

import { ResourceCreateDto, ResourceUpdateDto } from "../dto/resource.dto";

import ResourceEntity from "../entities/resource.entity";
import UserEntity from "../../users/entities/user.entity";

@Injectable()
export class ResourceService {
  constructor(
    @InjectRepository(ResourceEntity)
    private readonly resourceRepository: Repository<ResourceEntity>,
  ) {
    //----
  }

  public async findAll(
    query: PaginateQuery,
  ): Promise<Paginated<ResourceEntity>> {
    return paginate(query, this.resourceRepository, {
      sortableColumns: ["id", "resourceName", "resourceStatus"],
      //nullSort: 'last',
      searchableColumns: ["resourceName"],
      defaultSortBy: [["id", "DESC"]],
      // filterableColumns: {
      // 	resourceStatus: [FilterOperator.EQ],
      // },
    });
  }

  async findOne(id: number): Promise<ResourceEntity> {
    return this.resourceRepository.findOneBy({ id: id });
  }


  async remove(id: number): Promise<DeleteResult> {
    const resource = await this.resourceRepository.findOneBy({ id });
    if (!resource) {
      throw new NotFoundException("Resource not found!");
    } else {
      const fileExists = await this.isFileExists("uploads/" + resource.resourcePath);
      if (fileExists) {
        fs.unlinkSync("uploads/" + resource.resourcePath);
      }
      return await this.resourceRepository.delete(id);
    }
  }
  

  async findResource(
    options: Partial<{ resourceName?: string; resourceStatus?: string }>,
  ): Promise<ResourceEntity | undefined> {
    try {
      const queryBuilder =
        this.resourceRepository.createQueryBuilder("resource");
      // .leftJoinAndSelect('resource.role', 'role')
      if (options?.resourceName) {
        queryBuilder.orWhere("resource.resourceName = :resourceName", {
          resourceName: options.resourceName,
        });
      }
      if (options?.resourceStatus) {
        queryBuilder.orWhere("resource.resourceStatus = :resourceStatus", {
          resourceStatus: options.resourceStatus,
        });
      }
      queryBuilder.addSelect([
        "resource.id",
        "resource.resourceName",
        "resource.resourceStatus",
      ]);
      
      return await queryBuilder.getOne();
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async create(
    body: ResourceCreateDto,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<ResourceEntity | undefined> {
    try {
      if (!body?.resourceName && !body?.resourceStatus) {
        throw new BadRequestException("please enter required fields");
      }
      const resource = null;
      if (!resource) {
        return await this.resourceRepository.save({
          ...body,
          timesheet: null,
          uploadedBy: user,
        });
      } else {
        return resource;
      }
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async saveToResource(
    file: Express.Multer.File,
    newFileName: string,
    user?: UserEntity,
    moveToPath?: string,
    category?: string,
  ): Promise<ResourceEntity | undefined> {
    const fileExt = mime.extension(file.mimetype);
    // the delimiter is usually / but on windows it's \
    const delimiterOFthisOS = process.platform === "win32" ? "\\" : "/"; //even on 64 bit! os.platform() == 'Windows_NT'
    let newPath =
      moveToPath.replace("/", delimiterOFthisOS) +
      delimiterOFthisOS +
      newFileName; //file.filename

    if (!fs.existsSync(moveToPath)) {
      fs.mkdirSync(moveToPath, { recursive: true });
    }

    //Auto append a suffix if the file is already exists in the path:
    if (fs.existsSync(newPath + "." + fileExt)) {
      const extender = file.filename.split("-").pop().split(".")[0];
      newPath += "-" + extender;
      console.log(">>>File_Exist:", newPath + "." + fileExt);
    }
    newPath += "." + fileExt;

    console.log(
      ">>>oldPath, newPath",
      process.platform,
      delimiterOFthisOS,
      file.path,
      newPath,
    );
    fs.rename(file.path, newPath, function (err) {
      if (err) throw err;
      console.log("Successfully moved the file: ", file.path);
    });

    const resourceCreateDto = new ResourceCreateDto();
    resourceCreateDto.resourceName = newFileName + fileExt;
    resourceCreateDto.resourceMimeType = file.mimetype ?? "";
    resourceCreateDto.resourceCategory = category;
    resourceCreateDto.resourcePath = newPath
      .replace(/\\/g, "/")
      .replace("uploads/", "");

    return this.create(resourceCreateDto, user, file);
  }

  async updateToResource(
    newFile: Express.Multer.File,
    newFileName: string,
    resource: ResourceEntity,
    user: UserEntity,
    moveToPath: string,
    category: string,
  ): Promise<ResourceEntity | undefined> {
    //1. delete file from DB records
    if (resource?.id) {
      await this.remove(resource.id);
    }

    //2. save the newly uploaded file and return
    return await this.saveToResource(
      newFile,
      newFileName,
      user,
      moveToPath,
      category,
    );
  }

  async update(id: number, body: ResourceUpdateDto) {
    try {
      const resource = await this.resourceRepository.findOneBy({ id }); //TODO: Need to check;
      if (!resource) {
        throw new NotFoundException("Resource not found");
      }

      const updatedResource = await this.resourceRepository.save({
        ...body,
        id,
      });
      return await this.resourceRepository.findOneBy({
        id: updatedResource.id,
      });
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async getFilePath(fs_path: string): Promise<string> {
    try {
      if (fs.existsSync(fs_path)) {
        return fs_path;
      } else if (fs_path &&fs_path.includes("_")) {
        const [left_part, right_part] = fs_path?.split("_");
        const [, ext] = right_part?.split(".");
        const base_image_path = left_part + "." + ext;
        return base_image_path;
      } else {
        throw new NotFoundException("File not found");
      }
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async isFileExists(path) {
    return fs.existsSync(path); //path.join(docfolder,file.originalname
  }

  async createDepartment(
    body: ResourceCreateDto,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<ResourceEntity | undefined> {
    try {
      if (!body?.resourceName && !body?.resourceStatus) {
        throw new BadRequestException("please enter required fields");
      }

      return this.create(body, user, file);
      
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.sqlMessage || error?.response?.message || "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
    }
  }

  async saveToResourceDepartment(
    file: Express.Multer.File,
    newFileName: string,
    user: UserEntity,
    moveToPath?: string,
    category?: string,
  ): Promise<ResourceEntity | undefined> {
    const fileExt = mime.extension(file.mimetype);
    // the delimiter is usually / but on windows it's \
    const delimiterOFthisOS = process.platform === "win32" ? "\\" : "/"; //even on 64 bit! os.platform() == 'Windows_NT'
    let newPath =
      moveToPath.replace("/", delimiterOFthisOS) +
      delimiterOFthisOS +
      newFileName; //file.filename

    if (!fs.existsSync(moveToPath)) {
      fs.mkdirSync(moveToPath, { recursive: true });
    }

    //Auto append a suffix if the file is already exists in the path:
    if (fs.existsSync(newPath + "." + fileExt)) {
      const extender = file.filename.split("-").pop().split(".")[0];
      newPath += "-" + extender;
      console.log(">>>File_Exist:", newPath + "." + fileExt);
    }
    newPath += "." + fileExt;

    console.log(
      ">>>oldPath, newPath",
      process.platform,
      delimiterOFthisOS,
      file.path,
      newPath,
    );
    fs.rename(file.path, newPath, function (err) {
      if (err) throw err;
      console.log("Successfully moved the file: ", file.path);
    });

    const resourceCreateDto = new ResourceCreateDto();
    resourceCreateDto.resourceName = newFileName + fileExt;
    resourceCreateDto.resourceMimeType = file.mimetype ?? "";
    resourceCreateDto.resourceCategory = category;
    resourceCreateDto.resourcePath = newPath
      .replace(/\\/g, "/")
      .replace("uploads/", ""); 

    return this.createDepartment(resourceCreateDto, user, file);
  }

  async updateToResourceDepartment(
    newFile: Express.Multer.File,
    newFileName: string,
    resource: ResourceEntity,
    user: UserEntity,
    moveToPath: string,
    category: string,
  ): Promise<ResourceEntity | undefined> {
    //1. delete file from DB records
    if (resource?.id) {
      await this.remove(resource.id);
    }

    //2. save the newly uploaded file and return
    return await this.saveToResourceDepartment(
      newFile,
      newFileName,
      user,
      moveToPath,
      category,
    );
  }
}
