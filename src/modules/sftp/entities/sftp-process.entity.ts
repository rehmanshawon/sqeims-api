import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('sftp_process') // Table name
export class SftpProcess {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'varchar', length: 500 })
    name: string;

    @Column({ type: 'varchar', length: 500 })
    systemName: string;

    @Column({ nullable: true, type: "varchar", length: 500 })
    processingPath: string;

    @Column({ nullable: true, type: "varchar", length: 500 })
    outboundPath: string;

    @Column({ nullable: true, type: "varchar", length: 500 })
    clientOutboundPath: string;

    @Column({ type: 'int', default: 0 })
    numberOfInvoice: number;

    @Column({ type: 'boolean', default: false })
    movedToOutbound: boolean;

    @Column({ type: 'timestamp', nullable: true })
    nextHitTime: Date;

    @Column({ type: 'int', default: 0 })
    hitCount: number;

    @Column('simple-array')
    invoiceNumbers: string[];
    
    @Column({ type: 'json', nullable: true })
    originalPayloadMapper: Record<string, any>;
}
