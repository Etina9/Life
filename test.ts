// --experimental-transform-types

// enum Color {
//     RED,
//     BLUE
// }

// const res: Color = Color.RED;
// console.log(res)

// enum是一个已经过时的语法 https://typescript.tv/best-practices/why-typescript-enums-are-dead/

const isValid: boolean = true;
const num1: number = 12;
const str: string = "hello";
const arr: string[] = ["a", "b", "c"];
const obj: { name: string; age: number } = { name: "Alice", age: 30 };
const func: () => void = () => console.log("hello");
const undef: undefined = undefined;
const truple: [string, number, boolean] = ["hello", 42, true];

console.log(isValid, num1, str, arr);
console.log(typeof isValid, typeof num1, typeof str, typeof arr, typeof obj, typeof func, typeof undef, typeof truple);

// typeof 运算符在运行时返回值的类型
console.log(typeof null); // object (这是JavaScript的历史遗留问题)
console.log(typeof undefined); // undefined
console.log(typeof true); // boolean
console.log(typeof 12); // number
console.log(typeof "hello"); // string
console.log(typeof ["a", "b"]); // object

interface ABCConfig {
    name: string;
    age: number;
    height: number;
}

const config: ABCConfig = {
    name: "test",
    age: 25,
    height: 175
};

interface XYZConfig extends ABCConfig {
    weight: number;
}

type CDEConfig = Omit<XYZConfig, 'height'>;
type EFConfig = CDEConfig & { email: string };
type MyOmit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
type MyPick<T, K extends keyof T> = {
  [P in K]: T[P];
};

type MyInfer<T> = T extends infer R ? R : never;
// 1. Partial - 所有属性变可选
type MyPartial<T> = {
  [P in keyof T]?: T[P];
};

// 2. Required - 所有属性变必选
type MyRequired<T> = {
  [P in keyof T]-?: T[P];
};

// 3. Readonly - 所有属性变只读
type MyReadonly<T> = {
  readonly [P in keyof T]: T[P];
};

// 4. Record - 创建对象类型
type MyRecord<K extends string | number | symbol, T> = {
  [P in K]: T;
};

// 5. Exclude - 排除类型
type MyExclude<T, U> = T extends U ? never : T;

// 6. Extract - 提取类型
type MyExtract<T, U> = T extends U ? T : never;

// 7. ReturnType - 获取函数返回类型
type MyReturnType<T extends (...args: any) => any> = 
  T extends (...args: any) => infer R ? R : never;

let object: {};
object = 'a';
console.log(object);
console.log(typeof object);
console.log(Object.getPrototypeOf(object));

