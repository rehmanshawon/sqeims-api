import { Transform } from "class-transformer";
import {
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  UpdateDateColumn,
  DeleteDateColumn,
} from "typeorm";
import dayjs from "dayjs";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";

export default abstract class AbstractEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: false, unique: true, length: 40, type: "varchar" })
  uuid: string;

  // @CreateDateColumn({select: false})
  @CreateDateColumn()
  @Transform(({ value }) => dayjs(value).format("MMM D, YYYY h:mm:ss A"))
  createdAt: Date;

  // @Column({ nullable: true, select: false })
  @Column({ nullable: true, select: false })
  createdBy: number;

  // @ManyToOne((type) => UserEntity)
  // @JoinColumn()
  // createdBy2: UserEntity;

  // @RelationId((entity: AbstractEntity) => entity.createdBy) // you need to specify target relation
  // createdById2: number

  // @UpdateDateColumn({select: false})
  @UpdateDateColumn({ select: false })
  @Transform(({ value }) => dayjs(value).format("MMM D, YYYY h:mm:ss A"))
  updatedAt: Date;

  // @Column({ nullable: true, select: false })
  @Column({ nullable: true, select: false })
  updatedBy: number;

  @Column({ nullable: false, default: true })
  @ApiPropertyOptional()
  @IsOptional()
  status: boolean;

  @DeleteDateColumn({ select: false })
  @Transform(({ value }) =>
    value ? dayjs(value).format("MMM D, YYYY h:mm:ss A") : value,
  )
  deletedAt: Date;

  @Column({ nullable: true, select: false })
  deletedBy: number;

  @Column({ nullable: false, default: false, select: false })
  @ApiPropertyOptional()
  @IsOptional()
  isDeleted: boolean;
}
