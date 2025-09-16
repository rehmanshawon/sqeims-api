import AbstractEntity from "src/common/entities/abstract.entity";
import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import DataMappingEntity from "./data-mapping.entity";

@Entity("data_mapping_type")
export default class DataMappingTypeEntity extends AbstractEntity {
    @Column({ nullable: false, type: "varchar", length: 50 })
    tableName: string;

    @Column({ nullable: false, type: "varchar", length: 50 })
    fieldToMap: string;

    @OneToMany(() => DataMappingEntity, (dm) => dm.dataMappingType)
    @JoinColumn()
    dataMapping: DataMappingEntity[];
}