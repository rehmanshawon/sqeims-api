import AbstractEntity from "src/common/entities/abstract.entity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { BusinessAppEntity } from "../../business-apps/entities/businessApp.entity";

@Entity("business_app_activity")
export class BusinessAppActivityEntity extends AbstractEntity{

    @ManyToOne(() => BusinessAppEntity, (app) => app.businessApp)
    @JoinColumn()
    app: BusinessAppEntity;

    @Column({ unique: false, nullable: false, type: "varchar", length: 150 })
    endPoint: string;
    
    @Column({ nullable: false, type: "integer", default: 0 })
    count: number;

    @Column({ nullable: false, type: "integer", default: 0 })
    duration: number;

    @Column({ nullable: false, type: "datetime"})
    countStartedAt: Date;
}
