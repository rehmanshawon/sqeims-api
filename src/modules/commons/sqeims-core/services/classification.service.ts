import { Injectable } from "@nestjs/common";
import ClassificationEntity from "../entities/classification.entity";
import { ClassificationRepository } from "../repositories/classification.repository.service";

@Injectable()
export class ClassificationService {
    constructor(private readonly classificationRepository: ClassificationRepository) { }

    async getClassificationEntity(classificationText: string): Promise<ClassificationEntity> {
        const isOnlyDigits = /^\d+$/.test(classificationText);
        let classification: ClassificationEntity;

        if (isOnlyDigits) {
            classification = await this.getClassificationByCode(classificationText);
        }
        else {
            classification = await this.getClassificationByFullDesc(classificationText);

            if (!classification) {
                classification = await this.getClassificationByPartialDesc(classificationText);
            }
        }

        return classification;
    }

    async getClassificationByCode(code: string): Promise<ClassificationEntity> {
        const allRows = await this.classificationRepository.findAll();

        const classificationEntity = allRows.find(classification => classification.classificationCode == code);
        return classificationEntity;
    }

    private async getClassificationByFullDesc(fullDesc: string): Promise<ClassificationEntity> {
        const allRows = await this.classificationRepository.findAll();

        const classificationEntity = allRows.find(classification => classification.classificationDescription.trim().toLowerCase() == fullDesc?.toLowerCase());

        return classificationEntity;
    }

    private async getClassificationByPartialDesc(partialDesc: string): Promise<ClassificationEntity> {
        const allRows = await this.classificationRepository.findAll();

        const classificationEntity = allRows.find((classification, index) => {
            let extraAllowedTexts: string[] = null;

            if (classification.extraAllowedTexts && classification.extraAllowedTexts.trim().length > 0) {
                extraAllowedTexts = JSON.parse(classification.extraAllowedTexts);
            }

            if (!extraAllowedTexts) return false;

            return extraAllowedTexts.some(text => text.trim().toLowerCase() === partialDesc?.toLowerCase())
        });

        return classificationEntity;
    }
}