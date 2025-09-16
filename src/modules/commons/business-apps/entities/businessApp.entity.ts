import AbstractEntity from "src/common/entities/abstract.entity";
import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import { BusinessAppActivityEntity } from "../../business-app-activity/entities/business-app-activity.entity";

@Entity("business_app")
export class BusinessAppEntity extends AbstractEntity {

    @Column({ unique: true, nullable: false, type: "varchar", length: 150 })
    appName: string;
    
    @Column({ unique: true, nullable: false, type: "varchar", length: 32 })
    appId: string;

    @Column({ unique: false, nullable: false, type: "varchar", length: 32 })
    appSecret: string;

    @OneToMany(() => BusinessAppActivityEntity, (businessApp) => businessApp.app)
    @JoinColumn()
    businessApp: BusinessAppActivityEntity[];
}