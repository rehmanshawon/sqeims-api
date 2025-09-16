import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { CountryService } from "src/modules/commons/sqeims-core/services/country.service";
import { MeasurementService } from "src/modules/commons/sqeims-core/services/measurement.service";
import ClassificationEntity from "src/modules/commons/sqeims-core/entities/classification.entity";
import { ErrorUtils } from "../../utils/error-utils";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";
import InvoiceDetailsEntity from "../entities/invoice-details.entity";
import { CommonUtility } from "../utils/common.utility";

@Injectable()
export class InvoiceDetailsService {
  constructor(
    private readonly measurementService: MeasurementService,
    private readonly countryService: CountryService,
  ) { }

  async validateAndPrepareEnityFromDto(invoiceDetailsDto: InvoiceDetailsDto[], classifications: ClassificationEntity[]): Promise<InvoiceDetailsEntity[]> {
    let invDetails: any[] = [];

    // create and save new invoice details according to invoice
    for (let i = 0; i < invoiceDetailsDto?.length; i++) {
      // Check if originCountry is provided
      let country = null;
      if (invoiceDetailsDto[i].originCountry) {
        try{
          country = await this.countryService.findByCode(
            invoiceDetailsDto[i].originCountry,
          );
  
          if (!country) {
            throw new NotFoundException();
          }
        } catch(e){
          ErrorUtils.throwNotFoundException(`invoiceDetails.${i}.originCountry`, "Origin Country not found!");
        }
      }

      let classification;
      try {
        classification = classifications.find((el) => (el.classificationCode === invoiceDetailsDto[i].classification || el.classificationDescription === invoiceDetailsDto[i].classification))

      } catch (error) {
        console.log(error);
        ErrorUtils.throwNotFoundException(`invoiceDetails.${i}.classification`, "classification code is not correct !");

      }
  
      // Check if originCountry is provided
      let measurement = null;
      let taxType = null;
      let taxRate = null;
      // console.log(invoiceDetailsDto[i])
      if (invoiceDetailsDto[i]?.measurement) {
        measurement = await this.measurementService.getmeasurementByCode(
          invoiceDetailsDto[i].measurement,
        );

        if (!measurement) {
          ErrorUtils.throwNotFoundException(`invoiceDetails.${i}.measurement`, "The measurement entity not found!");
        }
      }

      // check and validate taxRate if rate greater than 0 when taxtype equal to 06
      if (invoiceDetailsDto[i]?.taxAmountDetails) {
        taxType = invoiceDetailsDto[i]?.taxAmountDetails[0]?.taxType;
        taxRate = invoiceDetailsDto[i]?.taxAmountDetails[0]?.rate;
        if(invoiceDetailsDto[i]?.taxAmountDetails[0]?.taxType == '06'){
          if(invoiceDetailsDto[i]?.taxAmountDetails[0]?.rate > 0 || invoiceDetailsDto[i]?.taxAmountDetails[0]?.amount != 0)
            ErrorUtils.throwBadRequestException(`invoiceDetails.${i}.taxAmountDetails`, "The taxRate and taxAmount should be 0 when taxtype is '06'");
        }
      }


      const invoiceDetails = {
        ...invoiceDetailsDto[i],
        classification: classification,
        originCountry: country,
        measurement: measurement,
        subtotal: CommonUtility.roundToDecimals(
          invoiceDetailsDto[i].subTotal,
          3,
        ),
        feeChargeDetails: JSON.stringify(invoiceDetailsDto[i].feeChargeDetails),
        totalDiscountDetails: JSON.stringify(invoiceDetailsDto[i].totalDiscountDetails),
        taxAmountDetails: JSON.stringify(invoiceDetailsDto[i].taxAmountDetails),
        taxType: taxType,
        taxRate: taxRate
      };

      invDetails.push(invoiceDetails);
    }

    const invoiceDetailsEntityList = invDetails as InvoiceDetailsEntity[];

    return invoiceDetailsEntityList;
  }
}
