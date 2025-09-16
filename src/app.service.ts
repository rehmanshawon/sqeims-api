import { Injectable } from "@nestjs/common";

@Injectable()
export class AppService {
  getHello(): string {
    return "Welcome to Smart e-Invoicing System(SMARTeIS)!";
  }

  getServerHealth(): string {
    return "SMARTeIS Server is up and running";
  }
}
