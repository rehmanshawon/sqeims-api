import { INestApplication, HttpStatus } from "@nestjs/common";
import request from "supertest";
import { randomInt } from "crypto";
import dayjs from "dayjs"
import { departmentPayload } from "../e2e/department.e2e-payload";
import { setUpApp } from "test/utilities/setup-app";

describe("DepartmentController (e2e)", () => {
    let app: INestApplication;
    let token: string;
    const date = dayjs().format('YYYY-MM-DD');


    beforeAll(async () => {
        const setUp = await setUpApp();
        app = setUp.app;
        await app.init();

        // Obtain a valid token for the user
        const loginResponse = await request(app.getHttpServer())
            .post('/auth/login')
            .send({ emailOrPhone: 'ashraf@skillquotient.net', password: 'P@ssw0rd' });
        token = loginResponse.body.token.accessToken;
    });

    afterAll(async () => {
        await app.close();
    });

    let id;
    departmentPayload.create.name = `${departmentPayload.create.name}-${randomInt(90000)}`
    departmentPayload.create.email = `e2e${randomInt(90)}${departmentPayload.create.email}`
    departmentPayload.create.companyCode = `${departmentPayload.create.companyCode}-${randomInt(90000)}`
    departmentPayload.create.sstRegNo = `${departmentPayload.create.sstRegNo}-${randomInt(900)}`
    departmentPayload.create.ttRegNo = `${departmentPayload.create.ttRegNo}-${randomInt(90000)}`

    const changeDepartment = (departmentPayload, name, email, companyCode, sstRegNo, ttRegNo) => {
        name ? departmentPayload.name = `${departmentPayload.name}-${randomInt(90000)}` : departmentPayload.name
        email ? departmentPayload.email = `e2e${randomInt(90)}${departmentPayload.email}` : departmentPayload.email
        companyCode ? departmentPayload.companyCode = `${departmentPayload.companyCode}-${randomInt(90000)}` : departmentPayload.companyCode
        sstRegNo ? departmentPayload.sstRegNo = `${departmentPayload.sstRegNo}-${randomInt(90000)}` : departmentPayload.sstRegNo
        ttRegNo ? departmentPayload.ttRegNo = `${departmentPayload.ttRegNo}-${randomInt(90000)}` : departmentPayload.ttRegNo
        return departmentPayload;
    }

    it("Should create a new department", async () => {
        const response = await request(app.getHttpServer())
            .post('/department')
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.create)
            .expect(HttpStatus.OK);

        // Validate the response
        expect(response.body.data).toHaveProperty('id');
        expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
        id = response.body.data.id

    });

    it("Should return Bad Request if department name already exists", async () => {
        const response = await request(app.getHttpServer())
            .post('/department')
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.create)
            .expect(HttpStatus.BAD_REQUEST);
        expect(response.body.message).toBe("Entity name already exist!");
        expect(response).toHaveProperty('statusCode', HttpStatus.BAD_REQUEST);
    });

    it("Should return Bad Request if department company code already exists", async () => {

        departmentPayload.create = changeDepartment(departmentPayload.create, 1, 1, 0, 0, 0)
        const response = await request(app.getHttpServer())
            .post('/department')
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.create)
            .expect(HttpStatus.BAD_REQUEST);
        expect(response.body.message).toBe("Entity Company Code already exist!");
        expect(response).toHaveProperty('statusCode', HttpStatus.BAD_REQUEST);
    });

    it("Should return Bad Request if department sst registration number already exists", async () => {

        departmentPayload.create = changeDepartment(departmentPayload.create, 1, 1, 1, 0, 0)
        const response = await request(app.getHttpServer())
            .post('/department')
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.create)
            .expect(HttpStatus.BAD_REQUEST);
        expect(response.body.message).toBe("Entity sst registration number already exist!");
        expect(response).toHaveProperty('statusCode', HttpStatus.BAD_REQUEST);
    });

    it("Should return Bad Request if department Tourism tax registration number already exists", async () => {

        departmentPayload.create = changeDepartment(departmentPayload.create, 1, 1, 1, 1, 0)
        const response = await request(app.getHttpServer())
            .post('/department')
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.create)
            .expect(HttpStatus.BAD_REQUEST);
        expect(response.body.message).toBe("Tourism tax registration number already exist!");
        expect(response).toHaveProperty('statusCode', HttpStatus.BAD_REQUEST);
    });

    it("Should update department", async () => {
        const departmentResponse = await request(app.getHttpServer())
            .put(`/department/${id}`)
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.update)
            .expect(HttpStatus.OK)
        expect(departmentResponse.body.id).toBe(id);
        expect(departmentResponse.body.companyCode).toBe(departmentPayload.update.companyCode);
        expect(departmentResponse).toHaveProperty('statusCode', HttpStatus.OK);
    });

    it("Should return Not Found if department ID does not exist", async () => {
        const response = await request(app.getHttpServer())
            .put(`/department/99999`)  //Trying to update entity/department which is not present
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.update)
            .expect(HttpStatus.BAD_REQUEST);
        expect(response.body.message).toBe("Entity not found");
        expect(response).toHaveProperty('statusCode', HttpStatus.BAD_REQUEST);
    });

    it("Should return Precondition Failed if department name already exists", async () => {
        departmentPayload.update = changeDepartment(departmentPayload.update, 0, 1, 1, 1, 1);
        const res = await request(app.getHttpServer())
            .get(`/department/${id - 1}`)
            .set('Authorization', `Bearer ${token}`)
            .expect(HttpStatus.OK);
        departmentPayload.update.name = res.body.name;
        const response = await request(app.getHttpServer())
            .put(`/department/${id}`)
            .set('Authorization', `Bearer ${token}`)
            .send(departmentPayload.update)
            .expect(HttpStatus.BAD_REQUEST);
        expect(response.body.message).toBe("Entity name already exist!");
        expect(response).toHaveProperty('statusCode', HttpStatus.BAD_REQUEST);
    });

});