import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SftpProcess } from '../entities/sftp-process.entity';
import { CreateSftpProcessDto, UpdateSftpProcessDto } from '../dto/sftp-process.dto';
// import { QUEUE_MOVE_TO_OUTBOUND } from '../constants/scheduler.constants';
// import { StorageService } from 'src/modules/storage_adapter/storage.interface';
// import { Queue } from 'bull';
// import { InjectQueue } from "@nestjs/bull";
@Injectable()
export class SftpProcessService  {
    constructor(
        // @InjectQueue(QUEUE_MOVE_TO_OUTBOUND) private queue: Queue,
        @InjectRepository(SftpProcess)
        private readonly sftpProcessRepository: Repository<SftpProcess>,
    ) { }

    // async onModuleInit() {
    //     if (this.queue.client.status === "ready") {
    //       console.log(`Queue [${QUEUE_MOVE_TO_OUTBOUND}] is initialized`);
    //     }
    //   }

    async create(createSftpProcessDto: CreateSftpProcessDto): Promise<SftpProcess> {
        const newProcess = this.sftpProcessRepository.create(createSftpProcessDto);
        return await this.sftpProcessRepository.save(newProcess);
    }

    async findAll(): Promise<SftpProcess[]> {
        return await this.sftpProcessRepository.find();
    }

    async findOne(id: number): Promise<SftpProcess> {
        return await this.sftpProcessRepository.findOne({ where: { id } });
    }

    async update(id: number, updateSftpProcessDto: UpdateSftpProcessDto): Promise<SftpProcess> {
        await this.sftpProcessRepository.update(id, updateSftpProcessDto);
        return await this.findOne(id);
    }

    async delete(id: number): Promise<void> {
        await this.sftpProcessRepository.delete(id);
    }
}
