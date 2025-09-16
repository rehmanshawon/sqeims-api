import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import CountryEntity from "./country.entity";
import StateEntity from "./state.entity";
import DepartmentEntity from "../../department/entities/department.entity";

@Entity("core_city")
export default class CityEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ nullable: true, type: "varchar", length: 6, unique: false })
    countryCode: string;

    @Column({ nullable: true, type: "varchar", length: 6, unique: false })
    cityCode: string;

    @Column({ nullable: true, type: "varchar", length: 150, unique: false })
    cityName: string;

    @Column({ nullable: true, type: "varchar", length: 50, unique: false })
    stateCode: string;

    @Column({ nullable: false, type: "boolean", default: true })
    @IsOptional()
    isActive: boolean;

    @OneToMany(() => DepartmentEntity, (department) => department.city)
    @JoinColumn()
    departments: DepartmentEntity[];

    @ManyToOne(() => StateEntity, (state) => state.city)
    @JoinColumn()
    state: StateEntity;
}
