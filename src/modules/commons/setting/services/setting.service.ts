import { Injectable, BadRequestException, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { paginate, Paginated, PaginateQuery } from "nestjs-paginate";
// import { RedisCacheService } from 'src/shared/services/redis-cache.service';
import { Repository, In } from "typeorm";

import { SettingCreateDto, SettingUpdateDto } from "../dto/setting.dto";

import SettingEntity from "../entities/setting.entity";

@Injectable()
export class SettingService implements OnModuleInit {
  constructor(
    @InjectRepository(SettingEntity)
    private readonly settingRepository: Repository<SettingEntity>, // private redisCacheService: RedisCacheService,
  ) {
    //----
  }

  // * Settings
  settingsInfo = [
    {
      id: 2,
      key: "itemsPerPage",
      val: "8",
    },
  ];

  public async findAll(
    query: PaginateQuery,
  ): Promise<Paginated<SettingEntity>> {
    return paginate(query, this.settingRepository, {
      sortableColumns: ["id", "key", "val"],
      //nullSort: 'last',
      searchableColumns: ["key", "val"],
      defaultSortBy: [["id", "DESC"]],
      // filterableColumns: {
      // 	val: [FilterOperator.EQ],
      // },
    });
  }

  async get(key: string): Promise<string | boolean> {
    // console.log("key : ", key);
    const settingDb = await this.settingRepository.findOneBy({ key: key });
    // console.log("settingDb : ", settingDb);
    if (settingDb) {
      return settingDb.val;
    }
    return false;
  }

  async getBulk(keys: string[] | string): Promise<object> {
    const settings = {};
    if (typeof keys == "string") {
      keys = keys.split(",").map((res) => res);
    }
    const settingsDb = await this.settingRepository.find({
      where: { key: In(keys) },
    });
    if (settingsDb) {
      settingsDb.forEach(async (item) => {
        settings[item.key] = item.val;
      });
    }
    return settings;
  }

  async set(body: SettingCreateDto): Promise<SettingEntity | undefined> {
    try {
      if (!body?.key || !body?.val) {
        throw new BadRequestException("please enter required fields");
      }

      const settingNew = new SettingUpdateDto();
      Object.assign(settingNew, body);

      const settingDb = await this.settingRepository.findOneBy({
        key: body.key,
      });
      if (settingDb) {
        settingNew.id = settingDb.id;
      }

      return await this.settingRepository.save(settingNew);
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async setBulk(
    body: SettingCreateDto[],
  ): Promise<SettingEntity[] | undefined> {
    try {
      if (body?.length == 0) {
        throw new BadRequestException("please enter required fields");
      }

      const settings: SettingUpdateDto[] = await Promise.all(
        body.map(async (item): Promise<SettingUpdateDto> => {
          const settingDb = await this.settingRepository.findOneBy({
            key: item.key,
          });

          if (settingDb) {
            //only update
            const settingEdit = new SettingUpdateDto();
            settingEdit.id = settingDb.id;
            settingEdit.key = item.key;
            settingEdit.val = item.val;
            console.log(">>>Here1", settingEdit);
            return settingEdit;
          } else {
            //only create
            const settingAdd = new SettingCreateDto();
            settingAdd.key = item.key;
            settingAdd.val = item.val;
            console.log(">>>Here2", settingAdd);
            return settingAdd;
          }
        }),
      );
      console.log(">>>settings", settings);
      return await this.settingRepository.save(settings);
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async remove(key: string): Promise<void> {
    await this.settingRepository.delete({ key: key });
  }

  async seed() {
    try {
      const isDev = String(process.env.NODE_ENV) !== "production";

      if (isDev) {
        let numUpdated = 0;
        for (const settingInfo of this.settingsInfo) {
          const found = await this.settingRepository.findOne({
            where: {
              key: settingInfo.key,
            },
          });

          if (!found) {
            await this.settingRepository.insert(settingInfo);
            numUpdated++;
          }
        }

        if (numUpdated > 0) {
          console.log(`⚙️ Successfully seeded ${numUpdated} setting(s)!`);
        }
      }
    } catch (error) {
      console.error(error);
    }
  }

  onModuleInit() {
    this.seed();
  }
}
