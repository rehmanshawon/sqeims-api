import { Entity, Column, JoinColumn, ManyToOne } from "typeorm";
import AbstractEntity from "../../../common/entities/abstract.entity";
import UserEntity from "../../users/entities/user.entity";

export enum ResourceStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

@Entity("resource")
export default class ResourceEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 100 })
  resourceName: string;

  @Column({ nullable: false, type: "varchar", length: 255 })
  resourcePath: string;

  @Column({ nullable: false, type: "varchar", length: 100 })
  resourceMimeType: string;

  @Column({ nullable: false, type: "varchar", length: 50 })
  resourceCategory: string; //timesheet|avatar|etc.

  @Column({
    nullable: false,
    type: "enum",
    enum: ResourceStatus,
    default: ResourceStatus.ACTIVE,
  })
  resourceStatus: ResourceStatus;

  @ManyToOne(() => UserEntity, (user) => user.resources)
  @JoinColumn()
  uploadedBy: UserEntity;

  // @ManyToOne(() => PartyEntity, (party) => party.resources)
  // @JoinColumn()
  // party: PartyEntity;
  // @RelationId((entity: ResourceEntity) => entity.createdBy) // you need to specify target relation
  // createdById2: number
}
