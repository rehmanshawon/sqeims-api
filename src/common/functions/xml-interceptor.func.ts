import { CallHandler } from '@nestjs/common';
import { map } from 'rxjs';
import * as xml2js from 'xml2js';

export const xmlRegexp =
  /^(text\/xml|application\/([\w!#%&`^~]+[+])?xml)$/i;

export const mime = (request) => {
  const str = request.headers['content-type'] || '';
  return str.split(';')[0];
};

export const convertToXml = (data) => {
  const builder = new xml2js.Builder();
  const xml = builder.buildObject(data);
  return xml;
};

export const parseXml = async (xmlData) => {
  const parser = new xml2js.Parser({
    async: false,
    explicitRoot: true,
    explicitArray: false,
    normalize: true,
    normalizeTags: false,
    trim: true,
  });

  try {
    const parsedXml = await new Promise((resolve, reject) => {
      parser.parseString(xmlData, (err, result) => {
        if (err) {
          return reject(err);
        }
        resolve(result);
      });
    });
    return parsedXml;
  } catch (error) {
    console.error("Error parsing XML:", error);
    return { root: { error: `Error parsing XML: ${error}` } };
  }
};

export const processXml = async (request): Promise<any> => {
  const dataChunks = [];

  request.on("data", (chunk) => {
    dataChunks.push(chunk);
  });

  return new Promise((resolve, reject) => {
    request.on("end", async () => {
      const xmlData = Buffer.concat(dataChunks).toString("utf8");
      request.rawBody = xmlData;
      const parsedXml = await parseXml(xmlData);
      resolve(parsedXml);
    });
  });
};

export const sendErrorResponse = (
  {
    message,
    error,
    statusCode,
  }: {
    message: string;
    error: string;
    statusCode: number;
  },
  handler: CallHandler,
  response,
) => {
  response.set('Content-Type', 'text/xml');
  response.status(400).send(
    convertToXml({
      message,
      error,
      statusCode,
    }),
  );
  return handleXmlResponse(handler);
};

export const handleXmlResponse = (handler) => {
  return handler.handle().pipe(
    map((data) => {
      return convertToXml(data);
    }),
  );
};