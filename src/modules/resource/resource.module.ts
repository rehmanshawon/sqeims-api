import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import ResourceEntity from "./entities/resource.entity";
import { ResourceService } from "./services/resource.service";
import { ResourceController } from "./controllers/resource/resource.controller";
import { ResourceSubscriber } from "./subscribers/resource.subscriber";

@Module({
  imports: [TypeOrmModule.forFeature([ResourceEntity])],
  providers: [ResourceService, ResourceSubscriber],
  exports: [ResourceService],
  controllers: [ResourceController],
})
export class ResourceModule {}
