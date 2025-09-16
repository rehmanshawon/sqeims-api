import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import MSICCodeEntity from "./msicCode.entity";

@Entity('core_msic_category')
export default class MsicCategoryEntity extends AbstractEntity {
  @Column({ nullable: false, type: 'varchar', length: 2 })
  group: string

  @Column({ nullable: false, type: 'varchar', length: 300, unique: true })
  description: string

  @ManyToOne(() => MsicCategoryEntity, (category) => category.child)
  // @JoinColumn()
  parent: MsicCategoryEntity

  @OneToMany(() => MSICCodeEntity, (msic) => msic.msicCategory)
  @JoinColumn()
  msicCode: MSICCodeEntity[]

  @OneToMany(() => MsicCategoryEntity, (category) => category.parent)
  // @JoinColumn()
  child: MsicCategoryEntity[]
}