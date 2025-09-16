// my-custom.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const XmlTransformerMetadataKey = 'xmlTransformerDecoratorData';

export const XmlTransformer = (transformFunction: Function) =>
  SetMetadata(XmlTransformerMetadataKey, transformFunction);