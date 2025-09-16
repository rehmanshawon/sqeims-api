import AbstractEntity from "src/common/entities/abstract.entity";
import { Column, Entity, JoinColumn, JoinTable, ManyToOne } from "typeorm";
import DataMappingTypeEntity from "./data-mapping-type.entity";
import DepartmentEntity from "../../commons/department/entities/department.entity";

@Entity("data_mapping")
export default class DataMappingEntity extends AbstractEntity {
    @Column({ nullable: false, type: "varchar", length: 50})
    clientCode: string;

    @Column({ nullable: false, type: "varchar", length: 50 })
    irbmCode: string;

    @ManyToOne(() => DataMappingTypeEntity, (dmt) => dmt.dataMapping)
    @JoinTable()
    dataMappingType: DataMappingTypeEntity;

    @ManyToOne(() => DepartmentEntity, (department) => department.dataMapping)
    @JoinColumn()
    department: DepartmentEntity;
}
