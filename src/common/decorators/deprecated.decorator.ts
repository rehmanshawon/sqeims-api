export function Deprecated(message: string = ''): MethodDecorator {
    return (target: any, key: string | symbol, descriptor: PropertyDescriptor) => {
        console.warn(`DEPRECATED: ${message}`);
        return descriptor;
    };
}