import { extname } from "path";

export const imageFileFilter = (req, file, callback) => {
  if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
    return callback(new Error("Only image files are allowed!"), false);
  }
  callback(null, true);
};

export const allImageAndDocExcelFileFilter = (req, file, callback) => {
  if (!file.originalname.match(/\.(pdf|doc|docx|xls|xlsx|jpg|jpeg|png|gif)$/)) {
    return callback(new Error("Only image files are allowed!"), false);
  }
  callback(null, true);
};

export const timesheetFileFilter = (req, file, callback) => {
  // if (!file.originalname.match(/\.(pdf|xlsx)$/)) {
  // 	return callback(new Error('Only PDF and Excel files are allowed!'), false);
  // }
  if (!file.originalname.match(/\.(pdf)$/)) {
    return callback(new Error("Only PDF files are allowed!"), false);
  }
  callback(null, true);
};

export const renameFileName = (req, file, callback) => {
  const name = file.originalname.split(".")[0];
  const fileExtName = extname(file.originalname);
  const randomName = Array(4)
    .fill(null)
    .map(() => Math.round(Math.random() * 16).toString(16))
    .join("");
  callback(null, `${name}-${randomName}${fileExtName}`);
};

export const renameTimesheetName = (req, file, callback) => {
  const name = file.originalname.split(".")[0];
  const fileExtName = extname(file.originalname);
  const randomName = Array(4)
    .fill(null)
    .map(() => Math.round(Math.random() * 16).toString(16))
    .join("");
  callback(null, `${name}-${randomName}${fileExtName}`);
};
