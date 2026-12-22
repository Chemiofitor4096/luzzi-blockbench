/*!
MIT License

Copyright (c) 2025 blockbench-mcp-pro contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Zod
MIT License

Copyright (c) 2025 Colin McDonnell

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var LuzziBlockbenchMCP = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	//#region ../../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/util.js
	var util;
	(function(util) {
		util.assertEqual = (_) => {};
		function assertIs(_arg) {}
		util.assertIs = assertIs;
		function assertNever(_x) {
			throw new Error();
		}
		util.assertNever = assertNever;
		util.arrayToEnum = (items) => {
			const obj = {};
			for (const item of items) obj[item] = item;
			return obj;
		};
		util.getValidEnumValues = (obj) => {
			const validKeys = util.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
			const filtered = {};
			for (const k of validKeys) filtered[k] = obj[k];
			return util.objectValues(filtered);
		};
		util.objectValues = (obj) => {
			return util.objectKeys(obj).map(function(e) {
				return obj[e];
			});
		};
		util.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
			const keys = [];
			for (const key in object) if (Object.prototype.hasOwnProperty.call(object, key)) keys.push(key);
			return keys;
		};
		util.find = (arr, checker) => {
			for (const item of arr) if (checker(item)) return item;
		};
		util.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
		function joinValues(array, separator = " | ") {
			return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
		}
		util.joinValues = joinValues;
		util.jsonStringifyReplacer = (_, value) => {
			if (typeof value === "bigint") return value.toString();
			return value;
		};
	})(util || (util = {}));
	var objectUtil;
	(function(objectUtil) {
		objectUtil.mergeShapes = (first, second) => {
			return {
				...first,
				...second
			};
		};
	})(objectUtil || (objectUtil = {}));
	const ZodParsedType = util.arrayToEnum([
		"string",
		"nan",
		"number",
		"integer",
		"float",
		"boolean",
		"date",
		"bigint",
		"symbol",
		"function",
		"undefined",
		"null",
		"array",
		"object",
		"unknown",
		"promise",
		"void",
		"never",
		"map",
		"set"
	]);
	const getParsedType = (data) => {
		switch (typeof data) {
			case "undefined": return ZodParsedType.undefined;
			case "string": return ZodParsedType.string;
			case "number": return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
			case "boolean": return ZodParsedType.boolean;
			case "function": return ZodParsedType.function;
			case "bigint": return ZodParsedType.bigint;
			case "symbol": return ZodParsedType.symbol;
			case "object":
				if (Array.isArray(data)) return ZodParsedType.array;
				if (data === null) return ZodParsedType.null;
				if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") return ZodParsedType.promise;
				if (typeof Map !== "undefined" && data instanceof Map) return ZodParsedType.map;
				if (typeof Set !== "undefined" && data instanceof Set) return ZodParsedType.set;
				if (typeof Date !== "undefined" && data instanceof Date) return ZodParsedType.date;
				return ZodParsedType.object;
			default: return ZodParsedType.unknown;
		}
	};
	//#endregion
	//#region ../../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/ZodError.js
	const ZodIssueCode = util.arrayToEnum([
		"invalid_type",
		"invalid_literal",
		"custom",
		"invalid_union",
		"invalid_union_discriminator",
		"invalid_enum_value",
		"unrecognized_keys",
		"invalid_arguments",
		"invalid_return_type",
		"invalid_date",
		"invalid_string",
		"too_small",
		"too_big",
		"invalid_intersection_types",
		"not_multiple_of",
		"not_finite"
	]);
	var ZodError = class ZodError extends Error {
		get errors() {
			return this.issues;
		}
		constructor(issues) {
			super();
			this.issues = [];
			this.addIssue = (sub) => {
				this.issues = [...this.issues, sub];
			};
			this.addIssues = (subs = []) => {
				this.issues = [...this.issues, ...subs];
			};
			const actualProto = new.target.prototype;
			if (Object.setPrototypeOf) Object.setPrototypeOf(this, actualProto);
			else this.__proto__ = actualProto;
			this.name = "ZodError";
			this.issues = issues;
		}
		format(_mapper) {
			const mapper = _mapper || function(issue) {
				return issue.message;
			};
			const fieldErrors = { _errors: [] };
			const processError = (error) => {
				for (const issue of error.issues) if (issue.code === "invalid_union") issue.unionErrors.map(processError);
				else if (issue.code === "invalid_return_type") processError(issue.returnTypeError);
				else if (issue.code === "invalid_arguments") processError(issue.argumentsError);
				else if (issue.path.length === 0) fieldErrors._errors.push(mapper(issue));
				else {
					let curr = fieldErrors;
					let i = 0;
					while (i < issue.path.length) {
						const el = issue.path[i];
						if (!(i === issue.path.length - 1)) curr[el] = curr[el] || { _errors: [] };
						else {
							curr[el] = curr[el] || { _errors: [] };
							curr[el]._errors.push(mapper(issue));
						}
						curr = curr[el];
						i++;
					}
				}
			};
			processError(this);
			return fieldErrors;
		}
		static assert(value) {
			if (!(value instanceof ZodError)) throw new Error(`Not a ZodError: ${value}`);
		}
		toString() {
			return this.message;
		}
		get message() {
			return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
		}
		get isEmpty() {
			return this.issues.length === 0;
		}
		flatten(mapper = (issue) => issue.message) {
			const fieldErrors = {};
			const formErrors = [];
			for (const sub of this.issues) if (sub.path.length > 0) {
				const firstEl = sub.path[0];
				fieldErrors[firstEl] = fieldErrors[firstEl] || [];
				fieldErrors[firstEl].push(mapper(sub));
			} else formErrors.push(mapper(sub));
			return {
				formErrors,
				fieldErrors
			};
		}
		get formErrors() {
			return this.flatten();
		}
	};
	ZodError.create = (issues) => {
		return new ZodError(issues);
	};
	//#endregion
	//#region ../../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/locales/en.js
	const errorMap = (issue, _ctx) => {
		let message;
		switch (issue.code) {
			case ZodIssueCode.invalid_type:
				if (issue.received === ZodParsedType.undefined) message = "Required";
				else message = `Expected ${issue.expected}, received ${issue.received}`;
				break;
			case ZodIssueCode.invalid_literal:
				message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
				break;
			case ZodIssueCode.unrecognized_keys:
				message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
				break;
			case ZodIssueCode.invalid_union:
				message = `Invalid input`;
				break;
			case ZodIssueCode.invalid_union_discriminator:
				message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
				break;
			case ZodIssueCode.invalid_enum_value:
				message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
				break;
			case ZodIssueCode.invalid_arguments:
				message = `Invalid function arguments`;
				break;
			case ZodIssueCode.invalid_return_type:
				message = `Invalid function return type`;
				break;
			case ZodIssueCode.invalid_date:
				message = `Invalid date`;
				break;
			case ZodIssueCode.invalid_string:
				if (typeof issue.validation === "object") {
					if ("includes" in issue.validation) {
						message = `Invalid input: must include "${issue.validation.includes}"`;
						if (typeof issue.validation.position === "number") message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
					} else if ("startsWith" in issue.validation) message = `Invalid input: must start with "${issue.validation.startsWith}"`;
					else if ("endsWith" in issue.validation) message = `Invalid input: must end with "${issue.validation.endsWith}"`;
					else util.assertNever(issue.validation);
				} else if (issue.validation !== "regex") message = `Invalid ${issue.validation}`;
				else message = "Invalid";
				break;
			case ZodIssueCode.too_small:
				if (issue.type === "array") message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
				else if (issue.type === "string") message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
				else if (issue.type === "number") message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
				else if (issue.type === "bigint") message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
				else if (issue.type === "date") message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
				else message = "Invalid input";
				break;
			case ZodIssueCode.too_big:
				if (issue.type === "array") message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
				else if (issue.type === "string") message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
				else if (issue.type === "number") message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
				else if (issue.type === "bigint") message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
				else if (issue.type === "date") message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
				else message = "Invalid input";
				break;
			case ZodIssueCode.custom:
				message = `Invalid input`;
				break;
			case ZodIssueCode.invalid_intersection_types:
				message = `Intersection results could not be merged`;
				break;
			case ZodIssueCode.not_multiple_of:
				message = `Number must be a multiple of ${issue.multipleOf}`;
				break;
			case ZodIssueCode.not_finite:
				message = "Number must be finite";
				break;
			default:
				message = _ctx.defaultError;
				util.assertNever(issue);
		}
		return { message };
	};
	//#endregion
	//#region ../../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/errors.js
	let overrideErrorMap = errorMap;
	function getErrorMap() {
		return overrideErrorMap;
	}
	//#endregion
	//#region ../../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/parseUtil.js
	const makeIssue = (params) => {
		const { data, path, errorMaps, issueData } = params;
		const fullPath = [...path, ...issueData.path || []];
		const fullIssue = {
			...issueData,
			path: fullPath
		};
		if (issueData.message !== void 0) return {
			...issueData,
			path: fullPath,
			message: issueData.message
		};
		let errorMessage = "";
		const maps = errorMaps.filter((m) => !!m).slice().reverse();
		for (const map of maps) errorMessage = map(fullIssue, {
			data,
			defaultError: errorMessage
		}).message;
		return {
			...issueData,
			path: fullPath,
			message: errorMessage
		};
	};
	function addIssueToContext(ctx, issueData) {
		const overrideMap = getErrorMap();
		const issue = makeIssue({
			issueData,
			data: ctx.data,
			path: ctx.path,
			errorMaps: [
				ctx.common.contextualErrorMap,
				ctx.schemaErrorMap,
				overrideMap,
				overrideMap === errorMap ? void 0 : errorMap
			].filter((x) => !!x)
		});
		ctx.common.issues.push(issue);
	}
	var ParseStatus = class ParseStatus {
		constructor() {
			this.value = "valid";
		}
		dirty() {
			if (this.value === "valid") this.value = "dirty";
		}
		abort() {
			if (this.value !== "aborted") this.value = "aborted";
		}
		static mergeArray(status, results) {
			const arrayValue = [];
			for (const s of results) {
				if (s.status === "aborted") return INVALID;
				if (s.status === "dirty") status.dirty();
				arrayValue.push(s.value);
			}
			return {
				status: status.value,
				value: arrayValue
			};
		}
		static async mergeObjectAsync(status, pairs) {
			const syncPairs = [];
			for (const pair of pairs) {
				const key = await pair.key;
				const value = await pair.value;
				syncPairs.push({
					key,
					value
				});
			}
			return ParseStatus.mergeObjectSync(status, syncPairs);
		}
		static mergeObjectSync(status, pairs) {
			const finalObject = {};
			for (const pair of pairs) {
				const { key, value } = pair;
				if (key.status === "aborted") return INVALID;
				if (value.status === "aborted") return INVALID;
				if (key.status === "dirty") status.dirty();
				if (value.status === "dirty") status.dirty();
				if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) finalObject[key.value] = value.value;
			}
			return {
				status: status.value,
				value: finalObject
			};
		}
	};
	const INVALID = Object.freeze({ status: "aborted" });
	const DIRTY = (value) => ({
		status: "dirty",
		value
	});
	const OK = (value) => ({
		status: "valid",
		value
	});
	const isAborted = (x) => x.status === "aborted";
	const isDirty = (x) => x.status === "dirty";
	const isValid = (x) => x.status === "valid";
	const isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;
	//#endregion
	//#region ../../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/errorUtil.js
	var errorUtil;
	(function(errorUtil) {
		errorUtil.errToObj = (message) => typeof message === "string" ? { message } : message || {};
		errorUtil.toString = (message) => typeof message === "string" ? message : message?.message;
	})(errorUtil || (errorUtil = {}));
	//#endregion
	//#region ../../node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/types.js
	var ParseInputLazyPath = class {
		constructor(parent, value, path, key) {
			this._cachedPath = [];
			this.parent = parent;
			this.data = value;
			this._path = path;
			this._key = key;
		}
		get path() {
			if (!this._cachedPath.length) {
				if (Array.isArray(this._key)) this._cachedPath.push(...this._path, ...this._key);
				else this._cachedPath.push(...this._path, this._key);
			}
			return this._cachedPath;
		}
	};
	const handleResult = (ctx, result) => {
		if (isValid(result)) return {
			success: true,
			data: result.value
		};
		else {
			if (!ctx.common.issues.length) throw new Error("Validation failed but no issues detected.");
			return {
				success: false,
				get error() {
					if (this._error) return this._error;
					const error = new ZodError(ctx.common.issues);
					this._error = error;
					return this._error;
				}
			};
		}
	};
	function processCreateParams(params) {
		if (!params) return {};
		const { errorMap, invalid_type_error, required_error, description } = params;
		if (errorMap && (invalid_type_error || required_error)) throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
		if (errorMap) return {
			errorMap,
			description
		};
		const customMap = (iss, ctx) => {
			const { message } = params;
			if (iss.code === "invalid_enum_value") return { message: message ?? ctx.defaultError };
			if (typeof ctx.data === "undefined") return { message: message ?? required_error ?? ctx.defaultError };
			if (iss.code !== "invalid_type") return { message: ctx.defaultError };
			return { message: message ?? invalid_type_error ?? ctx.defaultError };
		};
		return {
			errorMap: customMap,
			description
		};
	}
	var ZodType = class {
		get description() {
			return this._def.description;
		}
		_getType(input) {
			return getParsedType(input.data);
		}
		_getOrReturnCtx(input, ctx) {
			return ctx || {
				common: input.parent.common,
				data: input.data,
				parsedType: getParsedType(input.data),
				schemaErrorMap: this._def.errorMap,
				path: input.path,
				parent: input.parent
			};
		}
		_processInputParams(input) {
			return {
				status: new ParseStatus(),
				ctx: {
					common: input.parent.common,
					data: input.data,
					parsedType: getParsedType(input.data),
					schemaErrorMap: this._def.errorMap,
					path: input.path,
					parent: input.parent
				}
			};
		}
		_parseSync(input) {
			const result = this._parse(input);
			if (isAsync(result)) throw new Error("Synchronous parse encountered promise.");
			return result;
		}
		_parseAsync(input) {
			const result = this._parse(input);
			return Promise.resolve(result);
		}
		parse(data, params) {
			const result = this.safeParse(data, params);
			if (result.success) return result.data;
			throw result.error;
		}
		safeParse(data, params) {
			const ctx = {
				common: {
					issues: [],
					async: params?.async ?? false,
					contextualErrorMap: params?.errorMap
				},
				path: params?.path || [],
				schemaErrorMap: this._def.errorMap,
				parent: null,
				data,
				parsedType: getParsedType(data)
			};
			const result = this._parseSync({
				data,
				path: ctx.path,
				parent: ctx
			});
			return handleResult(ctx, result);
		}
		"~validate"(data) {
			const ctx = {
				common: {
					issues: [],
					async: !!this["~standard"].async
				},
				path: [],
				schemaErrorMap: this._def.errorMap,
				parent: null,
				data,
				parsedType: getParsedType(data)
			};
			if (!this["~standard"].async) try {
				const result = this._parseSync({
					data,
					path: [],
					parent: ctx
				});
				return isValid(result) ? { value: result.value } : { issues: ctx.common.issues };
			} catch (err) {
				if (err?.message?.toLowerCase()?.includes("encountered")) this["~standard"].async = true;
				ctx.common = {
					issues: [],
					async: true
				};
			}
			return this._parseAsync({
				data,
				path: [],
				parent: ctx
			}).then((result) => isValid(result) ? { value: result.value } : { issues: ctx.common.issues });
		}
		async parseAsync(data, params) {
			const result = await this.safeParseAsync(data, params);
			if (result.success) return result.data;
			throw result.error;
		}
		async safeParseAsync(data, params) {
			const ctx = {
				common: {
					issues: [],
					contextualErrorMap: params?.errorMap,
					async: true
				},
				path: params?.path || [],
				schemaErrorMap: this._def.errorMap,
				parent: null,
				data,
				parsedType: getParsedType(data)
			};
			const maybeAsyncResult = this._parse({
				data,
				path: ctx.path,
				parent: ctx
			});
			const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
			return handleResult(ctx, result);
		}
		refine(check, message) {
			const getIssueProperties = (val) => {
				if (typeof message === "string" || typeof message === "undefined") return { message };
				else if (typeof message === "function") return message(val);
				else return message;
			};
			return this._refinement((val, ctx) => {
				const result = check(val);
				const setError = () => ctx.addIssue({
					code: ZodIssueCode.custom,
					...getIssueProperties(val)
				});
				if (typeof Promise !== "undefined" && result instanceof Promise) return result.then((data) => {
					if (!data) {
						setError();
						return false;
					} else return true;
				});
				if (!result) {
					setError();
					return false;
				} else return true;
			});
		}
		refinement(check, refinementData) {
			return this._refinement((val, ctx) => {
				if (!check(val)) {
					ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
					return false;
				} else return true;
			});
		}
		_refinement(refinement) {
			return new ZodEffects({
				schema: this,
				typeName: ZodFirstPartyTypeKind.ZodEffects,
				effect: {
					type: "refinement",
					refinement
				}
			});
		}
		superRefine(refinement) {
			return this._refinement(refinement);
		}
		constructor(def) {
			this.spa = this.safeParseAsync;
			this._def = def;
			this.parse = this.parse.bind(this);
			this.safeParse = this.safeParse.bind(this);
			this.parseAsync = this.parseAsync.bind(this);
			this.safeParseAsync = this.safeParseAsync.bind(this);
			this.spa = this.spa.bind(this);
			this.refine = this.refine.bind(this);
			this.refinement = this.refinement.bind(this);
			this.superRefine = this.superRefine.bind(this);
			this.optional = this.optional.bind(this);
			this.nullable = this.nullable.bind(this);
			this.nullish = this.nullish.bind(this);
			this.array = this.array.bind(this);
			this.promise = this.promise.bind(this);
			this.or = this.or.bind(this);
			this.and = this.and.bind(this);
			this.transform = this.transform.bind(this);
			this.brand = this.brand.bind(this);
			this.default = this.default.bind(this);
			this.catch = this.catch.bind(this);
			this.describe = this.describe.bind(this);
			this.pipe = this.pipe.bind(this);
			this.readonly = this.readonly.bind(this);
			this.isNullable = this.isNullable.bind(this);
			this.isOptional = this.isOptional.bind(this);
			this["~standard"] = {
				version: 1,
				vendor: "zod",
				validate: (data) => this["~validate"](data)
			};
		}
		optional() {
			return ZodOptional.create(this, this._def);
		}
		nullable() {
			return ZodNullable.create(this, this._def);
		}
		nullish() {
			return this.nullable().optional();
		}
		array() {
			return ZodArray.create(this);
		}
		promise() {
			return ZodPromise.create(this, this._def);
		}
		or(option) {
			return ZodUnion.create([this, option], this._def);
		}
		and(incoming) {
			return ZodIntersection.create(this, incoming, this._def);
		}
		transform(transform) {
			return new ZodEffects({
				...processCreateParams(this._def),
				schema: this,
				typeName: ZodFirstPartyTypeKind.ZodEffects,
				effect: {
					type: "transform",
					transform
				}
			});
		}
		default(def) {
			const defaultValueFunc = typeof def === "function" ? def : () => def;
			return new ZodDefault({
				...processCreateParams(this._def),
				innerType: this,
				defaultValue: defaultValueFunc,
				typeName: ZodFirstPartyTypeKind.ZodDefault
			});
		}
		brand() {
			return new ZodBranded({
				typeName: ZodFirstPartyTypeKind.ZodBranded,
				type: this,
				...processCreateParams(this._def)
			});
		}
		catch(def) {
			const catchValueFunc = typeof def === "function" ? def : () => def;
			return new ZodCatch({
				...processCreateParams(this._def),
				innerType: this,
				catchValue: catchValueFunc,
				typeName: ZodFirstPartyTypeKind.ZodCatch
			});
		}
		describe(description) {
			const This = this.constructor;
			return new This({
				...this._def,
				description
			});
		}
		pipe(target) {
			return ZodPipeline.create(this, target);
		}
		readonly() {
			return ZodReadonly.create(this);
		}
		isOptional() {
			return this.safeParse(void 0).success;
		}
		isNullable() {
			return this.safeParse(null).success;
		}
	};
	const cuidRegex = /^c[^\s-]{8,}$/i;
	const cuid2Regex = /^[0-9a-z]+$/;
	const ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
	const uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
	const nanoidRegex = /^[a-z0-9_-]{21}$/i;
	const jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
	const durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
	const emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
	const _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
	let emojiRegex;
	const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
	const ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
	const ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
	const ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
	const base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
	const base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
	const dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
	const dateRegex = new RegExp(`^${dateRegexSource}$`);
	function timeRegexSource(args) {
		let secondsRegexSource = `[0-5]\\d`;
		if (args.precision) secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
		else if (args.precision == null) secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
		const secondsQuantifier = args.precision ? "+" : "?";
		return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
	}
	function timeRegex(args) {
		return new RegExp(`^${timeRegexSource(args)}$`);
	}
	function datetimeRegex(args) {
		let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
		const opts = [];
		opts.push(args.local ? `Z?` : `Z`);
		if (args.offset) opts.push(`([+-]\\d{2}:?\\d{2})`);
		regex = `${regex}(${opts.join("|")})`;
		return new RegExp(`^${regex}$`);
	}
	function isValidIP(ip, version) {
		if ((version === "v4" || !version) && ipv4Regex.test(ip)) return true;
		if ((version === "v6" || !version) && ipv6Regex.test(ip)) return true;
		return false;
	}
	function isValidJWT(jwt, alg) {
		if (!jwtRegex.test(jwt)) return false;
		try {
			const [header] = jwt.split(".");
			if (!header) return false;
			const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
			const decoded = JSON.parse(atob(base64));
			if (typeof decoded !== "object" || decoded === null) return false;
			if ("typ" in decoded && decoded?.typ !== "JWT") return false;
			if (!decoded.alg) return false;
			if (alg && decoded.alg !== alg) return false;
			return true;
		} catch {
			return false;
		}
	}
	function isValidCidr(ip, version) {
		if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) return true;
		if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) return true;
		return false;
	}
	var ZodString = class ZodString extends ZodType {
		_parse(input) {
			if (this._def.coerce) input.data = String(input.data);
			if (this._getType(input) !== ZodParsedType.string) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.string,
					received: ctx.parsedType
				});
				return INVALID;
			}
			const status = new ParseStatus();
			let ctx = void 0;
			for (const check of this._def.checks) if (check.kind === "min") {
				if (input.data.length < check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						minimum: check.value,
						type: "string",
						inclusive: true,
						exact: false,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				if (input.data.length > check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						maximum: check.value,
						type: "string",
						inclusive: true,
						exact: false,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "length") {
				const tooBig = input.data.length > check.value;
				const tooSmall = input.data.length < check.value;
				if (tooBig || tooSmall) {
					ctx = this._getOrReturnCtx(input, ctx);
					if (tooBig) addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						maximum: check.value,
						type: "string",
						inclusive: true,
						exact: true,
						message: check.message
					});
					else if (tooSmall) addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						minimum: check.value,
						type: "string",
						inclusive: true,
						exact: true,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "email") {
				if (!emailRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "email",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "emoji") {
				if (!emojiRegex) emojiRegex = new RegExp(_emojiRegex, "u");
				if (!emojiRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "emoji",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "uuid") {
				if (!uuidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "uuid",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "nanoid") {
				if (!nanoidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "nanoid",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "cuid") {
				if (!cuidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "cuid",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "cuid2") {
				if (!cuid2Regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "cuid2",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "ulid") {
				if (!ulidRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "ulid",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "url") try {
				new URL(input.data);
			} catch {
				ctx = this._getOrReturnCtx(input, ctx);
				addIssueToContext(ctx, {
					validation: "url",
					code: ZodIssueCode.invalid_string,
					message: check.message
				});
				status.dirty();
			}
			else if (check.kind === "regex") {
				check.regex.lastIndex = 0;
				if (!check.regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "regex",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "trim") input.data = input.data.trim();
			else if (check.kind === "includes") {
				if (!input.data.includes(check.value, check.position)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: {
							includes: check.value,
							position: check.position
						},
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "toLowerCase") input.data = input.data.toLowerCase();
			else if (check.kind === "toUpperCase") input.data = input.data.toUpperCase();
			else if (check.kind === "startsWith") {
				if (!input.data.startsWith(check.value)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: { startsWith: check.value },
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "endsWith") {
				if (!input.data.endsWith(check.value)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: { endsWith: check.value },
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "datetime") {
				if (!datetimeRegex(check).test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: "datetime",
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "date") {
				if (!dateRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: "date",
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "time") {
				if (!timeRegex(check).test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_string,
						validation: "time",
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "duration") {
				if (!durationRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "duration",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "ip") {
				if (!isValidIP(input.data, check.version)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "ip",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "jwt") {
				if (!isValidJWT(input.data, check.alg)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "jwt",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "cidr") {
				if (!isValidCidr(input.data, check.version)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "cidr",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "base64") {
				if (!base64Regex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "base64",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "base64url") {
				if (!base64urlRegex.test(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						validation: "base64url",
						code: ZodIssueCode.invalid_string,
						message: check.message
					});
					status.dirty();
				}
			} else util.assertNever(check);
			return {
				status: status.value,
				value: input.data
			};
		}
		_regex(regex, validation, message) {
			return this.refinement((data) => regex.test(data), {
				validation,
				code: ZodIssueCode.invalid_string,
				...errorUtil.errToObj(message)
			});
		}
		_addCheck(check) {
			return new ZodString({
				...this._def,
				checks: [...this._def.checks, check]
			});
		}
		email(message) {
			return this._addCheck({
				kind: "email",
				...errorUtil.errToObj(message)
			});
		}
		url(message) {
			return this._addCheck({
				kind: "url",
				...errorUtil.errToObj(message)
			});
		}
		emoji(message) {
			return this._addCheck({
				kind: "emoji",
				...errorUtil.errToObj(message)
			});
		}
		uuid(message) {
			return this._addCheck({
				kind: "uuid",
				...errorUtil.errToObj(message)
			});
		}
		nanoid(message) {
			return this._addCheck({
				kind: "nanoid",
				...errorUtil.errToObj(message)
			});
		}
		cuid(message) {
			return this._addCheck({
				kind: "cuid",
				...errorUtil.errToObj(message)
			});
		}
		cuid2(message) {
			return this._addCheck({
				kind: "cuid2",
				...errorUtil.errToObj(message)
			});
		}
		ulid(message) {
			return this._addCheck({
				kind: "ulid",
				...errorUtil.errToObj(message)
			});
		}
		base64(message) {
			return this._addCheck({
				kind: "base64",
				...errorUtil.errToObj(message)
			});
		}
		base64url(message) {
			return this._addCheck({
				kind: "base64url",
				...errorUtil.errToObj(message)
			});
		}
		jwt(options) {
			return this._addCheck({
				kind: "jwt",
				...errorUtil.errToObj(options)
			});
		}
		ip(options) {
			return this._addCheck({
				kind: "ip",
				...errorUtil.errToObj(options)
			});
		}
		cidr(options) {
			return this._addCheck({
				kind: "cidr",
				...errorUtil.errToObj(options)
			});
		}
		datetime(options) {
			if (typeof options === "string") return this._addCheck({
				kind: "datetime",
				precision: null,
				offset: false,
				local: false,
				message: options
			});
			return this._addCheck({
				kind: "datetime",
				precision: typeof options?.precision === "undefined" ? null : options?.precision,
				offset: options?.offset ?? false,
				local: options?.local ?? false,
				...errorUtil.errToObj(options?.message)
			});
		}
		date(message) {
			return this._addCheck({
				kind: "date",
				message
			});
		}
		time(options) {
			if (typeof options === "string") return this._addCheck({
				kind: "time",
				precision: null,
				message: options
			});
			return this._addCheck({
				kind: "time",
				precision: typeof options?.precision === "undefined" ? null : options?.precision,
				...errorUtil.errToObj(options?.message)
			});
		}
		duration(message) {
			return this._addCheck({
				kind: "duration",
				...errorUtil.errToObj(message)
			});
		}
		regex(regex, message) {
			return this._addCheck({
				kind: "regex",
				regex,
				...errorUtil.errToObj(message)
			});
		}
		includes(value, options) {
			return this._addCheck({
				kind: "includes",
				value,
				position: options?.position,
				...errorUtil.errToObj(options?.message)
			});
		}
		startsWith(value, message) {
			return this._addCheck({
				kind: "startsWith",
				value,
				...errorUtil.errToObj(message)
			});
		}
		endsWith(value, message) {
			return this._addCheck({
				kind: "endsWith",
				value,
				...errorUtil.errToObj(message)
			});
		}
		min(minLength, message) {
			return this._addCheck({
				kind: "min",
				value: minLength,
				...errorUtil.errToObj(message)
			});
		}
		max(maxLength, message) {
			return this._addCheck({
				kind: "max",
				value: maxLength,
				...errorUtil.errToObj(message)
			});
		}
		length(len, message) {
			return this._addCheck({
				kind: "length",
				value: len,
				...errorUtil.errToObj(message)
			});
		}
		nonempty(message) {
			return this.min(1, errorUtil.errToObj(message));
		}
		trim() {
			return new ZodString({
				...this._def,
				checks: [...this._def.checks, { kind: "trim" }]
			});
		}
		toLowerCase() {
			return new ZodString({
				...this._def,
				checks: [...this._def.checks, { kind: "toLowerCase" }]
			});
		}
		toUpperCase() {
			return new ZodString({
				...this._def,
				checks: [...this._def.checks, { kind: "toUpperCase" }]
			});
		}
		get isDatetime() {
			return !!this._def.checks.find((ch) => ch.kind === "datetime");
		}
		get isDate() {
			return !!this._def.checks.find((ch) => ch.kind === "date");
		}
		get isTime() {
			return !!this._def.checks.find((ch) => ch.kind === "time");
		}
		get isDuration() {
			return !!this._def.checks.find((ch) => ch.kind === "duration");
		}
		get isEmail() {
			return !!this._def.checks.find((ch) => ch.kind === "email");
		}
		get isURL() {
			return !!this._def.checks.find((ch) => ch.kind === "url");
		}
		get isEmoji() {
			return !!this._def.checks.find((ch) => ch.kind === "emoji");
		}
		get isUUID() {
			return !!this._def.checks.find((ch) => ch.kind === "uuid");
		}
		get isNANOID() {
			return !!this._def.checks.find((ch) => ch.kind === "nanoid");
		}
		get isCUID() {
			return !!this._def.checks.find((ch) => ch.kind === "cuid");
		}
		get isCUID2() {
			return !!this._def.checks.find((ch) => ch.kind === "cuid2");
		}
		get isULID() {
			return !!this._def.checks.find((ch) => ch.kind === "ulid");
		}
		get isIP() {
			return !!this._def.checks.find((ch) => ch.kind === "ip");
		}
		get isCIDR() {
			return !!this._def.checks.find((ch) => ch.kind === "cidr");
		}
		get isBase64() {
			return !!this._def.checks.find((ch) => ch.kind === "base64");
		}
		get isBase64url() {
			return !!this._def.checks.find((ch) => ch.kind === "base64url");
		}
		get minLength() {
			let min = null;
			for (const ch of this._def.checks) if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
			return min;
		}
		get maxLength() {
			let max = null;
			for (const ch of this._def.checks) if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
			return max;
		}
	};
	ZodString.create = (params) => {
		return new ZodString({
			checks: [],
			typeName: ZodFirstPartyTypeKind.ZodString,
			coerce: params?.coerce ?? false,
			...processCreateParams(params)
		});
	};
	function floatSafeRemainder(val, step) {
		const valDecCount = (val.toString().split(".")[1] || "").length;
		const stepDecCount = (step.toString().split(".")[1] || "").length;
		const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
		return Number.parseInt(val.toFixed(decCount).replace(".", "")) % Number.parseInt(step.toFixed(decCount).replace(".", "")) / 10 ** decCount;
	}
	var ZodNumber = class ZodNumber extends ZodType {
		constructor() {
			super(...arguments);
			this.min = this.gte;
			this.max = this.lte;
			this.step = this.multipleOf;
		}
		_parse(input) {
			if (this._def.coerce) input.data = Number(input.data);
			if (this._getType(input) !== ZodParsedType.number) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.number,
					received: ctx.parsedType
				});
				return INVALID;
			}
			let ctx = void 0;
			const status = new ParseStatus();
			for (const check of this._def.checks) if (check.kind === "int") {
				if (!util.isInteger(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.invalid_type,
						expected: "integer",
						received: "float",
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "min") {
				if (check.inclusive ? input.data < check.value : input.data <= check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						minimum: check.value,
						type: "number",
						inclusive: check.inclusive,
						exact: false,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				if (check.inclusive ? input.data > check.value : input.data >= check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						maximum: check.value,
						type: "number",
						inclusive: check.inclusive,
						exact: false,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "multipleOf") {
				if (floatSafeRemainder(input.data, check.value) !== 0) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.not_multiple_of,
						multipleOf: check.value,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "finite") {
				if (!Number.isFinite(input.data)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.not_finite,
						message: check.message
					});
					status.dirty();
				}
			} else util.assertNever(check);
			return {
				status: status.value,
				value: input.data
			};
		}
		gte(value, message) {
			return this.setLimit("min", value, true, errorUtil.toString(message));
		}
		gt(value, message) {
			return this.setLimit("min", value, false, errorUtil.toString(message));
		}
		lte(value, message) {
			return this.setLimit("max", value, true, errorUtil.toString(message));
		}
		lt(value, message) {
			return this.setLimit("max", value, false, errorUtil.toString(message));
		}
		setLimit(kind, value, inclusive, message) {
			return new ZodNumber({
				...this._def,
				checks: [...this._def.checks, {
					kind,
					value,
					inclusive,
					message: errorUtil.toString(message)
				}]
			});
		}
		_addCheck(check) {
			return new ZodNumber({
				...this._def,
				checks: [...this._def.checks, check]
			});
		}
		int(message) {
			return this._addCheck({
				kind: "int",
				message: errorUtil.toString(message)
			});
		}
		positive(message) {
			return this._addCheck({
				kind: "min",
				value: 0,
				inclusive: false,
				message: errorUtil.toString(message)
			});
		}
		negative(message) {
			return this._addCheck({
				kind: "max",
				value: 0,
				inclusive: false,
				message: errorUtil.toString(message)
			});
		}
		nonpositive(message) {
			return this._addCheck({
				kind: "max",
				value: 0,
				inclusive: true,
				message: errorUtil.toString(message)
			});
		}
		nonnegative(message) {
			return this._addCheck({
				kind: "min",
				value: 0,
				inclusive: true,
				message: errorUtil.toString(message)
			});
		}
		multipleOf(value, message) {
			return this._addCheck({
				kind: "multipleOf",
				value,
				message: errorUtil.toString(message)
			});
		}
		finite(message) {
			return this._addCheck({
				kind: "finite",
				message: errorUtil.toString(message)
			});
		}
		safe(message) {
			return this._addCheck({
				kind: "min",
				inclusive: true,
				value: Number.MIN_SAFE_INTEGER,
				message: errorUtil.toString(message)
			})._addCheck({
				kind: "max",
				inclusive: true,
				value: Number.MAX_SAFE_INTEGER,
				message: errorUtil.toString(message)
			});
		}
		get minValue() {
			let min = null;
			for (const ch of this._def.checks) if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
			return min;
		}
		get maxValue() {
			let max = null;
			for (const ch of this._def.checks) if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
			return max;
		}
		get isInt() {
			return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
		}
		get isFinite() {
			let max = null;
			let min = null;
			for (const ch of this._def.checks) if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") return true;
			else if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			} else if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
			return Number.isFinite(min) && Number.isFinite(max);
		}
	};
	ZodNumber.create = (params) => {
		return new ZodNumber({
			checks: [],
			typeName: ZodFirstPartyTypeKind.ZodNumber,
			coerce: params?.coerce || false,
			...processCreateParams(params)
		});
	};
	var ZodBigInt = class ZodBigInt extends ZodType {
		constructor() {
			super(...arguments);
			this.min = this.gte;
			this.max = this.lte;
		}
		_parse(input) {
			if (this._def.coerce) try {
				input.data = BigInt(input.data);
			} catch {
				return this._getInvalidInput(input);
			}
			if (this._getType(input) !== ZodParsedType.bigint) return this._getInvalidInput(input);
			let ctx = void 0;
			const status = new ParseStatus();
			for (const check of this._def.checks) if (check.kind === "min") {
				if (check.inclusive ? input.data < check.value : input.data <= check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						type: "bigint",
						minimum: check.value,
						inclusive: check.inclusive,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				if (check.inclusive ? input.data > check.value : input.data >= check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						type: "bigint",
						maximum: check.value,
						inclusive: check.inclusive,
						message: check.message
					});
					status.dirty();
				}
			} else if (check.kind === "multipleOf") {
				if (input.data % check.value !== BigInt(0)) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.not_multiple_of,
						multipleOf: check.value,
						message: check.message
					});
					status.dirty();
				}
			} else util.assertNever(check);
			return {
				status: status.value,
				value: input.data
			};
		}
		_getInvalidInput(input) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.bigint,
				received: ctx.parsedType
			});
			return INVALID;
		}
		gte(value, message) {
			return this.setLimit("min", value, true, errorUtil.toString(message));
		}
		gt(value, message) {
			return this.setLimit("min", value, false, errorUtil.toString(message));
		}
		lte(value, message) {
			return this.setLimit("max", value, true, errorUtil.toString(message));
		}
		lt(value, message) {
			return this.setLimit("max", value, false, errorUtil.toString(message));
		}
		setLimit(kind, value, inclusive, message) {
			return new ZodBigInt({
				...this._def,
				checks: [...this._def.checks, {
					kind,
					value,
					inclusive,
					message: errorUtil.toString(message)
				}]
			});
		}
		_addCheck(check) {
			return new ZodBigInt({
				...this._def,
				checks: [...this._def.checks, check]
			});
		}
		positive(message) {
			return this._addCheck({
				kind: "min",
				value: BigInt(0),
				inclusive: false,
				message: errorUtil.toString(message)
			});
		}
		negative(message) {
			return this._addCheck({
				kind: "max",
				value: BigInt(0),
				inclusive: false,
				message: errorUtil.toString(message)
			});
		}
		nonpositive(message) {
			return this._addCheck({
				kind: "max",
				value: BigInt(0),
				inclusive: true,
				message: errorUtil.toString(message)
			});
		}
		nonnegative(message) {
			return this._addCheck({
				kind: "min",
				value: BigInt(0),
				inclusive: true,
				message: errorUtil.toString(message)
			});
		}
		multipleOf(value, message) {
			return this._addCheck({
				kind: "multipleOf",
				value,
				message: errorUtil.toString(message)
			});
		}
		get minValue() {
			let min = null;
			for (const ch of this._def.checks) if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
			return min;
		}
		get maxValue() {
			let max = null;
			for (const ch of this._def.checks) if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
			return max;
		}
	};
	ZodBigInt.create = (params) => {
		return new ZodBigInt({
			checks: [],
			typeName: ZodFirstPartyTypeKind.ZodBigInt,
			coerce: params?.coerce ?? false,
			...processCreateParams(params)
		});
	};
	var ZodBoolean = class extends ZodType {
		_parse(input) {
			if (this._def.coerce) input.data = Boolean(input.data);
			if (this._getType(input) !== ZodParsedType.boolean) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.boolean,
					received: ctx.parsedType
				});
				return INVALID;
			}
			return OK(input.data);
		}
	};
	ZodBoolean.create = (params) => {
		return new ZodBoolean({
			typeName: ZodFirstPartyTypeKind.ZodBoolean,
			coerce: params?.coerce || false,
			...processCreateParams(params)
		});
	};
	var ZodDate = class ZodDate extends ZodType {
		_parse(input) {
			if (this._def.coerce) input.data = new Date(input.data);
			if (this._getType(input) !== ZodParsedType.date) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.date,
					received: ctx.parsedType
				});
				return INVALID;
			}
			if (Number.isNaN(input.data.getTime())) {
				addIssueToContext(this._getOrReturnCtx(input), { code: ZodIssueCode.invalid_date });
				return INVALID;
			}
			const status = new ParseStatus();
			let ctx = void 0;
			for (const check of this._def.checks) if (check.kind === "min") {
				if (input.data.getTime() < check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						message: check.message,
						inclusive: true,
						exact: false,
						minimum: check.value,
						type: "date"
					});
					status.dirty();
				}
			} else if (check.kind === "max") {
				if (input.data.getTime() > check.value) {
					ctx = this._getOrReturnCtx(input, ctx);
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						message: check.message,
						inclusive: true,
						exact: false,
						maximum: check.value,
						type: "date"
					});
					status.dirty();
				}
			} else util.assertNever(check);
			return {
				status: status.value,
				value: new Date(input.data.getTime())
			};
		}
		_addCheck(check) {
			return new ZodDate({
				...this._def,
				checks: [...this._def.checks, check]
			});
		}
		min(minDate, message) {
			return this._addCheck({
				kind: "min",
				value: minDate.getTime(),
				message: errorUtil.toString(message)
			});
		}
		max(maxDate, message) {
			return this._addCheck({
				kind: "max",
				value: maxDate.getTime(),
				message: errorUtil.toString(message)
			});
		}
		get minDate() {
			let min = null;
			for (const ch of this._def.checks) if (ch.kind === "min") {
				if (min === null || ch.value > min) min = ch.value;
			}
			return min != null ? new Date(min) : null;
		}
		get maxDate() {
			let max = null;
			for (const ch of this._def.checks) if (ch.kind === "max") {
				if (max === null || ch.value < max) max = ch.value;
			}
			return max != null ? new Date(max) : null;
		}
	};
	ZodDate.create = (params) => {
		return new ZodDate({
			checks: [],
			coerce: params?.coerce || false,
			typeName: ZodFirstPartyTypeKind.ZodDate,
			...processCreateParams(params)
		});
	};
	var ZodSymbol = class extends ZodType {
		_parse(input) {
			if (this._getType(input) !== ZodParsedType.symbol) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.symbol,
					received: ctx.parsedType
				});
				return INVALID;
			}
			return OK(input.data);
		}
	};
	ZodSymbol.create = (params) => {
		return new ZodSymbol({
			typeName: ZodFirstPartyTypeKind.ZodSymbol,
			...processCreateParams(params)
		});
	};
	var ZodUndefined = class extends ZodType {
		_parse(input) {
			if (this._getType(input) !== ZodParsedType.undefined) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.undefined,
					received: ctx.parsedType
				});
				return INVALID;
			}
			return OK(input.data);
		}
	};
	ZodUndefined.create = (params) => {
		return new ZodUndefined({
			typeName: ZodFirstPartyTypeKind.ZodUndefined,
			...processCreateParams(params)
		});
	};
	var ZodNull = class extends ZodType {
		_parse(input) {
			if (this._getType(input) !== ZodParsedType.null) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.null,
					received: ctx.parsedType
				});
				return INVALID;
			}
			return OK(input.data);
		}
	};
	ZodNull.create = (params) => {
		return new ZodNull({
			typeName: ZodFirstPartyTypeKind.ZodNull,
			...processCreateParams(params)
		});
	};
	var ZodAny = class extends ZodType {
		constructor() {
			super(...arguments);
			this._any = true;
		}
		_parse(input) {
			return OK(input.data);
		}
	};
	ZodAny.create = (params) => {
		return new ZodAny({
			typeName: ZodFirstPartyTypeKind.ZodAny,
			...processCreateParams(params)
		});
	};
	var ZodUnknown = class extends ZodType {
		constructor() {
			super(...arguments);
			this._unknown = true;
		}
		_parse(input) {
			return OK(input.data);
		}
	};
	ZodUnknown.create = (params) => {
		return new ZodUnknown({
			typeName: ZodFirstPartyTypeKind.ZodUnknown,
			...processCreateParams(params)
		});
	};
	var ZodNever = class extends ZodType {
		_parse(input) {
			const ctx = this._getOrReturnCtx(input);
			addIssueToContext(ctx, {
				code: ZodIssueCode.invalid_type,
				expected: ZodParsedType.never,
				received: ctx.parsedType
			});
			return INVALID;
		}
	};
	ZodNever.create = (params) => {
		return new ZodNever({
			typeName: ZodFirstPartyTypeKind.ZodNever,
			...processCreateParams(params)
		});
	};
	var ZodVoid = class extends ZodType {
		_parse(input) {
			if (this._getType(input) !== ZodParsedType.undefined) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.void,
					received: ctx.parsedType
				});
				return INVALID;
			}
			return OK(input.data);
		}
	};
	ZodVoid.create = (params) => {
		return new ZodVoid({
			typeName: ZodFirstPartyTypeKind.ZodVoid,
			...processCreateParams(params)
		});
	};
	var ZodArray = class ZodArray extends ZodType {
		_parse(input) {
			const { ctx, status } = this._processInputParams(input);
			const def = this._def;
			if (ctx.parsedType !== ZodParsedType.array) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.array,
					received: ctx.parsedType
				});
				return INVALID;
			}
			if (def.exactLength !== null) {
				const tooBig = ctx.data.length > def.exactLength.value;
				const tooSmall = ctx.data.length < def.exactLength.value;
				if (tooBig || tooSmall) {
					addIssueToContext(ctx, {
						code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
						minimum: tooSmall ? def.exactLength.value : void 0,
						maximum: tooBig ? def.exactLength.value : void 0,
						type: "array",
						inclusive: true,
						exact: true,
						message: def.exactLength.message
					});
					status.dirty();
				}
			}
			if (def.minLength !== null) {
				if (ctx.data.length < def.minLength.value) {
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						minimum: def.minLength.value,
						type: "array",
						inclusive: true,
						exact: false,
						message: def.minLength.message
					});
					status.dirty();
				}
			}
			if (def.maxLength !== null) {
				if (ctx.data.length > def.maxLength.value) {
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						maximum: def.maxLength.value,
						type: "array",
						inclusive: true,
						exact: false,
						message: def.maxLength.message
					});
					status.dirty();
				}
			}
			if (ctx.common.async) return Promise.all([...ctx.data].map((item, i) => {
				return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
			})).then((result) => {
				return ParseStatus.mergeArray(status, result);
			});
			const result = [...ctx.data].map((item, i) => {
				return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
			});
			return ParseStatus.mergeArray(status, result);
		}
		get element() {
			return this._def.type;
		}
		min(minLength, message) {
			return new ZodArray({
				...this._def,
				minLength: {
					value: minLength,
					message: errorUtil.toString(message)
				}
			});
		}
		max(maxLength, message) {
			return new ZodArray({
				...this._def,
				maxLength: {
					value: maxLength,
					message: errorUtil.toString(message)
				}
			});
		}
		length(len, message) {
			return new ZodArray({
				...this._def,
				exactLength: {
					value: len,
					message: errorUtil.toString(message)
				}
			});
		}
		nonempty(message) {
			return this.min(1, message);
		}
	};
	ZodArray.create = (schema, params) => {
		return new ZodArray({
			type: schema,
			minLength: null,
			maxLength: null,
			exactLength: null,
			typeName: ZodFirstPartyTypeKind.ZodArray,
			...processCreateParams(params)
		});
	};
	function deepPartialify(schema) {
		if (schema instanceof ZodObject) {
			const newShape = {};
			for (const key in schema.shape) {
				const fieldSchema = schema.shape[key];
				newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
			}
			return new ZodObject({
				...schema._def,
				shape: () => newShape
			});
		} else if (schema instanceof ZodArray) return new ZodArray({
			...schema._def,
			type: deepPartialify(schema.element)
		});
		else if (schema instanceof ZodOptional) return ZodOptional.create(deepPartialify(schema.unwrap()));
		else if (schema instanceof ZodNullable) return ZodNullable.create(deepPartialify(schema.unwrap()));
		else if (schema instanceof ZodTuple) return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
		else return schema;
	}
	var ZodObject = class ZodObject extends ZodType {
		constructor() {
			super(...arguments);
			this._cached = null;
			this.nonstrict = this.passthrough;
			this.augment = this.extend;
		}
		_getCached() {
			if (this._cached !== null) return this._cached;
			const shape = this._def.shape();
			const keys = util.objectKeys(shape);
			this._cached = {
				shape,
				keys
			};
			return this._cached;
		}
		_parse(input) {
			if (this._getType(input) !== ZodParsedType.object) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.object,
					received: ctx.parsedType
				});
				return INVALID;
			}
			const { status, ctx } = this._processInputParams(input);
			const { shape, keys: shapeKeys } = this._getCached();
			const extraKeys = [];
			if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
				for (const key in ctx.data) if (!shapeKeys.includes(key)) extraKeys.push(key);
			}
			const pairs = [];
			for (const key of shapeKeys) {
				const keyValidator = shape[key];
				const value = ctx.data[key];
				pairs.push({
					key: {
						status: "valid",
						value: key
					},
					value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
					alwaysSet: key in ctx.data
				});
			}
			if (this._def.catchall instanceof ZodNever) {
				const unknownKeys = this._def.unknownKeys;
				if (unknownKeys === "passthrough") for (const key of extraKeys) pairs.push({
					key: {
						status: "valid",
						value: key
					},
					value: {
						status: "valid",
						value: ctx.data[key]
					}
				});
				else if (unknownKeys === "strict") {
					if (extraKeys.length > 0) {
						addIssueToContext(ctx, {
							code: ZodIssueCode.unrecognized_keys,
							keys: extraKeys
						});
						status.dirty();
					}
				} else if (unknownKeys === "strip") {} else throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
			} else {
				const catchall = this._def.catchall;
				for (const key of extraKeys) {
					const value = ctx.data[key];
					pairs.push({
						key: {
							status: "valid",
							value: key
						},
						value: catchall._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
						alwaysSet: key in ctx.data
					});
				}
			}
			if (ctx.common.async) return Promise.resolve().then(async () => {
				const syncPairs = [];
				for (const pair of pairs) {
					const key = await pair.key;
					const value = await pair.value;
					syncPairs.push({
						key,
						value,
						alwaysSet: pair.alwaysSet
					});
				}
				return syncPairs;
			}).then((syncPairs) => {
				return ParseStatus.mergeObjectSync(status, syncPairs);
			});
			else return ParseStatus.mergeObjectSync(status, pairs);
		}
		get shape() {
			return this._def.shape();
		}
		strict(message) {
			errorUtil.errToObj;
			return new ZodObject({
				...this._def,
				unknownKeys: "strict",
				...message !== void 0 ? { errorMap: (issue, ctx) => {
					const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
					if (issue.code === "unrecognized_keys") return { message: errorUtil.errToObj(message).message ?? defaultError };
					return { message: defaultError };
				} } : {}
			});
		}
		strip() {
			return new ZodObject({
				...this._def,
				unknownKeys: "strip"
			});
		}
		passthrough() {
			return new ZodObject({
				...this._def,
				unknownKeys: "passthrough"
			});
		}
		extend(augmentation) {
			return new ZodObject({
				...this._def,
				shape: () => ({
					...this._def.shape(),
					...augmentation
				})
			});
		}
		merge(merging) {
			return new ZodObject({
				unknownKeys: merging._def.unknownKeys,
				catchall: merging._def.catchall,
				shape: () => ({
					...this._def.shape(),
					...merging._def.shape()
				}),
				typeName: ZodFirstPartyTypeKind.ZodObject
			});
		}
		setKey(key, schema) {
			return this.augment({ [key]: schema });
		}
		catchall(index) {
			return new ZodObject({
				...this._def,
				catchall: index
			});
		}
		pick(mask) {
			const shape = {};
			for (const key of util.objectKeys(mask)) if (mask[key] && this.shape[key]) shape[key] = this.shape[key];
			return new ZodObject({
				...this._def,
				shape: () => shape
			});
		}
		omit(mask) {
			const shape = {};
			for (const key of util.objectKeys(this.shape)) if (!mask[key]) shape[key] = this.shape[key];
			return new ZodObject({
				...this._def,
				shape: () => shape
			});
		}
		deepPartial() {
			return deepPartialify(this);
		}
		partial(mask) {
			const newShape = {};
			for (const key of util.objectKeys(this.shape)) {
				const fieldSchema = this.shape[key];
				if (mask && !mask[key]) newShape[key] = fieldSchema;
				else newShape[key] = fieldSchema.optional();
			}
			return new ZodObject({
				...this._def,
				shape: () => newShape
			});
		}
		required(mask) {
			const newShape = {};
			for (const key of util.objectKeys(this.shape)) if (mask && !mask[key]) newShape[key] = this.shape[key];
			else {
				let newField = this.shape[key];
				while (newField instanceof ZodOptional) newField = newField._def.innerType;
				newShape[key] = newField;
			}
			return new ZodObject({
				...this._def,
				shape: () => newShape
			});
		}
		keyof() {
			return createZodEnum(util.objectKeys(this.shape));
		}
	};
	ZodObject.create = (shape, params) => {
		return new ZodObject({
			shape: () => shape,
			unknownKeys: "strip",
			catchall: ZodNever.create(),
			typeName: ZodFirstPartyTypeKind.ZodObject,
			...processCreateParams(params)
		});
	};
	ZodObject.strictCreate = (shape, params) => {
		return new ZodObject({
			shape: () => shape,
			unknownKeys: "strict",
			catchall: ZodNever.create(),
			typeName: ZodFirstPartyTypeKind.ZodObject,
			...processCreateParams(params)
		});
	};
	ZodObject.lazycreate = (shape, params) => {
		return new ZodObject({
			shape,
			unknownKeys: "strip",
			catchall: ZodNever.create(),
			typeName: ZodFirstPartyTypeKind.ZodObject,
			...processCreateParams(params)
		});
	};
	var ZodUnion = class extends ZodType {
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			const options = this._def.options;
			function handleResults(results) {
				for (const result of results) if (result.result.status === "valid") return result.result;
				for (const result of results) if (result.result.status === "dirty") {
					ctx.common.issues.push(...result.ctx.common.issues);
					return result.result;
				}
				const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_union,
					unionErrors
				});
				return INVALID;
			}
			if (ctx.common.async) return Promise.all(options.map(async (option) => {
				const childCtx = {
					...ctx,
					common: {
						...ctx.common,
						issues: []
					},
					parent: null
				};
				return {
					result: await option._parseAsync({
						data: ctx.data,
						path: ctx.path,
						parent: childCtx
					}),
					ctx: childCtx
				};
			})).then(handleResults);
			else {
				let dirty = void 0;
				const issues = [];
				for (const option of options) {
					const childCtx = {
						...ctx,
						common: {
							...ctx.common,
							issues: []
						},
						parent: null
					};
					const result = option._parseSync({
						data: ctx.data,
						path: ctx.path,
						parent: childCtx
					});
					if (result.status === "valid") return result;
					else if (result.status === "dirty" && !dirty) dirty = {
						result,
						ctx: childCtx
					};
					if (childCtx.common.issues.length) issues.push(childCtx.common.issues);
				}
				if (dirty) {
					ctx.common.issues.push(...dirty.ctx.common.issues);
					return dirty.result;
				}
				const unionErrors = issues.map((issues) => new ZodError(issues));
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_union,
					unionErrors
				});
				return INVALID;
			}
		}
		get options() {
			return this._def.options;
		}
	};
	ZodUnion.create = (types, params) => {
		return new ZodUnion({
			options: types,
			typeName: ZodFirstPartyTypeKind.ZodUnion,
			...processCreateParams(params)
		});
	};
	const getDiscriminator = (type) => {
		if (type instanceof ZodLazy) return getDiscriminator(type.schema);
		else if (type instanceof ZodEffects) return getDiscriminator(type.innerType());
		else if (type instanceof ZodLiteral) return [type.value];
		else if (type instanceof ZodEnum) return type.options;
		else if (type instanceof ZodNativeEnum) return util.objectValues(type.enum);
		else if (type instanceof ZodDefault) return getDiscriminator(type._def.innerType);
		else if (type instanceof ZodUndefined) return [void 0];
		else if (type instanceof ZodNull) return [null];
		else if (type instanceof ZodOptional) return [void 0, ...getDiscriminator(type.unwrap())];
		else if (type instanceof ZodNullable) return [null, ...getDiscriminator(type.unwrap())];
		else if (type instanceof ZodBranded) return getDiscriminator(type.unwrap());
		else if (type instanceof ZodReadonly) return getDiscriminator(type.unwrap());
		else if (type instanceof ZodCatch) return getDiscriminator(type._def.innerType);
		else return [];
	};
	var ZodDiscriminatedUnion = class ZodDiscriminatedUnion extends ZodType {
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			if (ctx.parsedType !== ZodParsedType.object) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.object,
					received: ctx.parsedType
				});
				return INVALID;
			}
			const discriminator = this.discriminator;
			const discriminatorValue = ctx.data[discriminator];
			const option = this.optionsMap.get(discriminatorValue);
			if (!option) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_union_discriminator,
					options: Array.from(this.optionsMap.keys()),
					path: [discriminator]
				});
				return INVALID;
			}
			if (ctx.common.async) return option._parseAsync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx
			});
			else return option._parseSync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx
			});
		}
		get discriminator() {
			return this._def.discriminator;
		}
		get options() {
			return this._def.options;
		}
		get optionsMap() {
			return this._def.optionsMap;
		}
		static create(discriminator, options, params) {
			const optionsMap = new Map();
			for (const type of options) {
				const discriminatorValues = getDiscriminator(type.shape[discriminator]);
				if (!discriminatorValues.length) throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
				for (const value of discriminatorValues) {
					if (optionsMap.has(value)) throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
					optionsMap.set(value, type);
				}
			}
			return new ZodDiscriminatedUnion({
				typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
				discriminator,
				options,
				optionsMap,
				...processCreateParams(params)
			});
		}
	};
	function mergeValues(a, b) {
		const aType = getParsedType(a);
		const bType = getParsedType(b);
		if (a === b) return {
			valid: true,
			data: a
		};
		else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
			const bKeys = util.objectKeys(b);
			const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
			const newObj = {
				...a,
				...b
			};
			for (const key of sharedKeys) {
				const sharedValue = mergeValues(a[key], b[key]);
				if (!sharedValue.valid) return { valid: false };
				newObj[key] = sharedValue.data;
			}
			return {
				valid: true,
				data: newObj
			};
		} else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
			if (a.length !== b.length) return { valid: false };
			const newArray = [];
			for (let index = 0; index < a.length; index++) {
				const itemA = a[index];
				const itemB = b[index];
				const sharedValue = mergeValues(itemA, itemB);
				if (!sharedValue.valid) return { valid: false };
				newArray.push(sharedValue.data);
			}
			return {
				valid: true,
				data: newArray
			};
		} else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) return {
			valid: true,
			data: a
		};
		else return { valid: false };
	}
	var ZodIntersection = class extends ZodType {
		_parse(input) {
			const { status, ctx } = this._processInputParams(input);
			const handleParsed = (parsedLeft, parsedRight) => {
				if (isAborted(parsedLeft) || isAborted(parsedRight)) return INVALID;
				const merged = mergeValues(parsedLeft.value, parsedRight.value);
				if (!merged.valid) {
					addIssueToContext(ctx, { code: ZodIssueCode.invalid_intersection_types });
					return INVALID;
				}
				if (isDirty(parsedLeft) || isDirty(parsedRight)) status.dirty();
				return {
					status: status.value,
					value: merged.data
				};
			};
			if (ctx.common.async) return Promise.all([this._def.left._parseAsync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx
			}), this._def.right._parseAsync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx
			})]).then(([left, right]) => handleParsed(left, right));
			else return handleParsed(this._def.left._parseSync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx
			}), this._def.right._parseSync({
				data: ctx.data,
				path: ctx.path,
				parent: ctx
			}));
		}
	};
	ZodIntersection.create = (left, right, params) => {
		return new ZodIntersection({
			left,
			right,
			typeName: ZodFirstPartyTypeKind.ZodIntersection,
			...processCreateParams(params)
		});
	};
	var ZodTuple = class ZodTuple extends ZodType {
		_parse(input) {
			const { status, ctx } = this._processInputParams(input);
			if (ctx.parsedType !== ZodParsedType.array) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.array,
					received: ctx.parsedType
				});
				return INVALID;
			}
			if (ctx.data.length < this._def.items.length) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.too_small,
					minimum: this._def.items.length,
					inclusive: true,
					exact: false,
					type: "array"
				});
				return INVALID;
			}
			if (!this._def.rest && ctx.data.length > this._def.items.length) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.too_big,
					maximum: this._def.items.length,
					inclusive: true,
					exact: false,
					type: "array"
				});
				status.dirty();
			}
			const items = [...ctx.data].map((item, itemIndex) => {
				const schema = this._def.items[itemIndex] || this._def.rest;
				if (!schema) return null;
				return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
			}).filter((x) => !!x);
			if (ctx.common.async) return Promise.all(items).then((results) => {
				return ParseStatus.mergeArray(status, results);
			});
			else return ParseStatus.mergeArray(status, items);
		}
		get items() {
			return this._def.items;
		}
		rest(rest) {
			return new ZodTuple({
				...this._def,
				rest
			});
		}
	};
	ZodTuple.create = (schemas, params) => {
		if (!Array.isArray(schemas)) throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
		return new ZodTuple({
			items: schemas,
			typeName: ZodFirstPartyTypeKind.ZodTuple,
			rest: null,
			...processCreateParams(params)
		});
	};
	var ZodRecord = class ZodRecord extends ZodType {
		get keySchema() {
			return this._def.keyType;
		}
		get valueSchema() {
			return this._def.valueType;
		}
		_parse(input) {
			const { status, ctx } = this._processInputParams(input);
			if (ctx.parsedType !== ZodParsedType.object) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.object,
					received: ctx.parsedType
				});
				return INVALID;
			}
			const pairs = [];
			const keyType = this._def.keyType;
			const valueType = this._def.valueType;
			for (const key in ctx.data) pairs.push({
				key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
				value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
				alwaysSet: key in ctx.data
			});
			if (ctx.common.async) return ParseStatus.mergeObjectAsync(status, pairs);
			else return ParseStatus.mergeObjectSync(status, pairs);
		}
		get element() {
			return this._def.valueType;
		}
		static create(first, second, third) {
			if (second instanceof ZodType) return new ZodRecord({
				keyType: first,
				valueType: second,
				typeName: ZodFirstPartyTypeKind.ZodRecord,
				...processCreateParams(third)
			});
			return new ZodRecord({
				keyType: ZodString.create(),
				valueType: first,
				typeName: ZodFirstPartyTypeKind.ZodRecord,
				...processCreateParams(second)
			});
		}
	};
	var ZodMap = class extends ZodType {
		get keySchema() {
			return this._def.keyType;
		}
		get valueSchema() {
			return this._def.valueType;
		}
		_parse(input) {
			const { status, ctx } = this._processInputParams(input);
			if (ctx.parsedType !== ZodParsedType.map) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.map,
					received: ctx.parsedType
				});
				return INVALID;
			}
			const keyType = this._def.keyType;
			const valueType = this._def.valueType;
			const pairs = [...ctx.data.entries()].map(([key, value], index) => {
				return {
					key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
					value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
				};
			});
			if (ctx.common.async) {
				const finalMap = new Map();
				return Promise.resolve().then(async () => {
					for (const pair of pairs) {
						const key = await pair.key;
						const value = await pair.value;
						if (key.status === "aborted" || value.status === "aborted") return INVALID;
						if (key.status === "dirty" || value.status === "dirty") status.dirty();
						finalMap.set(key.value, value.value);
					}
					return {
						status: status.value,
						value: finalMap
					};
				});
			} else {
				const finalMap = new Map();
				for (const pair of pairs) {
					const key = pair.key;
					const value = pair.value;
					if (key.status === "aborted" || value.status === "aborted") return INVALID;
					if (key.status === "dirty" || value.status === "dirty") status.dirty();
					finalMap.set(key.value, value.value);
				}
				return {
					status: status.value,
					value: finalMap
				};
			}
		}
	};
	ZodMap.create = (keyType, valueType, params) => {
		return new ZodMap({
			valueType,
			keyType,
			typeName: ZodFirstPartyTypeKind.ZodMap,
			...processCreateParams(params)
		});
	};
	var ZodSet = class ZodSet extends ZodType {
		_parse(input) {
			const { status, ctx } = this._processInputParams(input);
			if (ctx.parsedType !== ZodParsedType.set) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.set,
					received: ctx.parsedType
				});
				return INVALID;
			}
			const def = this._def;
			if (def.minSize !== null) {
				if (ctx.data.size < def.minSize.value) {
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_small,
						minimum: def.minSize.value,
						type: "set",
						inclusive: true,
						exact: false,
						message: def.minSize.message
					});
					status.dirty();
				}
			}
			if (def.maxSize !== null) {
				if (ctx.data.size > def.maxSize.value) {
					addIssueToContext(ctx, {
						code: ZodIssueCode.too_big,
						maximum: def.maxSize.value,
						type: "set",
						inclusive: true,
						exact: false,
						message: def.maxSize.message
					});
					status.dirty();
				}
			}
			const valueType = this._def.valueType;
			function finalizeSet(elements) {
				const parsedSet = new Set();
				for (const element of elements) {
					if (element.status === "aborted") return INVALID;
					if (element.status === "dirty") status.dirty();
					parsedSet.add(element.value);
				}
				return {
					status: status.value,
					value: parsedSet
				};
			}
			const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
			if (ctx.common.async) return Promise.all(elements).then((elements) => finalizeSet(elements));
			else return finalizeSet(elements);
		}
		min(minSize, message) {
			return new ZodSet({
				...this._def,
				minSize: {
					value: minSize,
					message: errorUtil.toString(message)
				}
			});
		}
		max(maxSize, message) {
			return new ZodSet({
				...this._def,
				maxSize: {
					value: maxSize,
					message: errorUtil.toString(message)
				}
			});
		}
		size(size, message) {
			return this.min(size, message).max(size, message);
		}
		nonempty(message) {
			return this.min(1, message);
		}
	};
	ZodSet.create = (valueType, params) => {
		return new ZodSet({
			valueType,
			minSize: null,
			maxSize: null,
			typeName: ZodFirstPartyTypeKind.ZodSet,
			...processCreateParams(params)
		});
	};
	var ZodFunction = class ZodFunction extends ZodType {
		constructor() {
			super(...arguments);
			this.validate = this.implement;
		}
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			if (ctx.parsedType !== ZodParsedType.function) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.function,
					received: ctx.parsedType
				});
				return INVALID;
			}
			function makeArgsIssue(args, error) {
				return makeIssue({
					data: args,
					path: ctx.path,
					errorMaps: [
						ctx.common.contextualErrorMap,
						ctx.schemaErrorMap,
						getErrorMap(),
						errorMap
					].filter((x) => !!x),
					issueData: {
						code: ZodIssueCode.invalid_arguments,
						argumentsError: error
					}
				});
			}
			function makeReturnsIssue(returns, error) {
				return makeIssue({
					data: returns,
					path: ctx.path,
					errorMaps: [
						ctx.common.contextualErrorMap,
						ctx.schemaErrorMap,
						getErrorMap(),
						errorMap
					].filter((x) => !!x),
					issueData: {
						code: ZodIssueCode.invalid_return_type,
						returnTypeError: error
					}
				});
			}
			const params = { errorMap: ctx.common.contextualErrorMap };
			const fn = ctx.data;
			if (this._def.returns instanceof ZodPromise) {
				const me = this;
				return OK(async function(...args) {
					const error = new ZodError([]);
					const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
						error.addIssue(makeArgsIssue(args, e));
						throw error;
					});
					const result = await Reflect.apply(fn, this, parsedArgs);
					return await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
						error.addIssue(makeReturnsIssue(result, e));
						throw error;
					});
				});
			} else {
				const me = this;
				return OK(function(...args) {
					const parsedArgs = me._def.args.safeParse(args, params);
					if (!parsedArgs.success) throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
					const result = Reflect.apply(fn, this, parsedArgs.data);
					const parsedReturns = me._def.returns.safeParse(result, params);
					if (!parsedReturns.success) throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
					return parsedReturns.data;
				});
			}
		}
		parameters() {
			return this._def.args;
		}
		returnType() {
			return this._def.returns;
		}
		args(...items) {
			return new ZodFunction({
				...this._def,
				args: ZodTuple.create(items).rest(ZodUnknown.create())
			});
		}
		returns(returnType) {
			return new ZodFunction({
				...this._def,
				returns: returnType
			});
		}
		implement(func) {
			return this.parse(func);
		}
		strictImplement(func) {
			return this.parse(func);
		}
		static create(args, returns, params) {
			return new ZodFunction({
				args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
				returns: returns || ZodUnknown.create(),
				typeName: ZodFirstPartyTypeKind.ZodFunction,
				...processCreateParams(params)
			});
		}
	};
	var ZodLazy = class extends ZodType {
		get schema() {
			return this._def.getter();
		}
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			return this._def.getter()._parse({
				data: ctx.data,
				path: ctx.path,
				parent: ctx
			});
		}
	};
	ZodLazy.create = (getter, params) => {
		return new ZodLazy({
			getter,
			typeName: ZodFirstPartyTypeKind.ZodLazy,
			...processCreateParams(params)
		});
	};
	var ZodLiteral = class extends ZodType {
		_parse(input) {
			if (input.data !== this._def.value) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					received: ctx.data,
					code: ZodIssueCode.invalid_literal,
					expected: this._def.value
				});
				return INVALID;
			}
			return {
				status: "valid",
				value: input.data
			};
		}
		get value() {
			return this._def.value;
		}
	};
	ZodLiteral.create = (value, params) => {
		return new ZodLiteral({
			value,
			typeName: ZodFirstPartyTypeKind.ZodLiteral,
			...processCreateParams(params)
		});
	};
	function createZodEnum(values, params) {
		return new ZodEnum({
			values,
			typeName: ZodFirstPartyTypeKind.ZodEnum,
			...processCreateParams(params)
		});
	}
	var ZodEnum = class ZodEnum extends ZodType {
		_parse(input) {
			if (typeof input.data !== "string") {
				const ctx = this._getOrReturnCtx(input);
				const expectedValues = this._def.values;
				addIssueToContext(ctx, {
					expected: util.joinValues(expectedValues),
					received: ctx.parsedType,
					code: ZodIssueCode.invalid_type
				});
				return INVALID;
			}
			if (!this._cache) this._cache = new Set(this._def.values);
			if (!this._cache.has(input.data)) {
				const ctx = this._getOrReturnCtx(input);
				const expectedValues = this._def.values;
				addIssueToContext(ctx, {
					received: ctx.data,
					code: ZodIssueCode.invalid_enum_value,
					options: expectedValues
				});
				return INVALID;
			}
			return OK(input.data);
		}
		get options() {
			return this._def.values;
		}
		get enum() {
			const enumValues = {};
			for (const val of this._def.values) enumValues[val] = val;
			return enumValues;
		}
		get Values() {
			const enumValues = {};
			for (const val of this._def.values) enumValues[val] = val;
			return enumValues;
		}
		get Enum() {
			const enumValues = {};
			for (const val of this._def.values) enumValues[val] = val;
			return enumValues;
		}
		extract(values, newDef = this._def) {
			return ZodEnum.create(values, {
				...this._def,
				...newDef
			});
		}
		exclude(values, newDef = this._def) {
			return ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
				...this._def,
				...newDef
			});
		}
	};
	ZodEnum.create = createZodEnum;
	var ZodNativeEnum = class extends ZodType {
		_parse(input) {
			const nativeEnumValues = util.getValidEnumValues(this._def.values);
			const ctx = this._getOrReturnCtx(input);
			if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
				const expectedValues = util.objectValues(nativeEnumValues);
				addIssueToContext(ctx, {
					expected: util.joinValues(expectedValues),
					received: ctx.parsedType,
					code: ZodIssueCode.invalid_type
				});
				return INVALID;
			}
			if (!this._cache) this._cache = new Set(util.getValidEnumValues(this._def.values));
			if (!this._cache.has(input.data)) {
				const expectedValues = util.objectValues(nativeEnumValues);
				addIssueToContext(ctx, {
					received: ctx.data,
					code: ZodIssueCode.invalid_enum_value,
					options: expectedValues
				});
				return INVALID;
			}
			return OK(input.data);
		}
		get enum() {
			return this._def.values;
		}
	};
	ZodNativeEnum.create = (values, params) => {
		return new ZodNativeEnum({
			values,
			typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
			...processCreateParams(params)
		});
	};
	var ZodPromise = class extends ZodType {
		unwrap() {
			return this._def.type;
		}
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.promise,
					received: ctx.parsedType
				});
				return INVALID;
			}
			const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
			return OK(promisified.then((data) => {
				return this._def.type.parseAsync(data, {
					path: ctx.path,
					errorMap: ctx.common.contextualErrorMap
				});
			}));
		}
	};
	ZodPromise.create = (schema, params) => {
		return new ZodPromise({
			type: schema,
			typeName: ZodFirstPartyTypeKind.ZodPromise,
			...processCreateParams(params)
		});
	};
	var ZodEffects = class extends ZodType {
		innerType() {
			return this._def.schema;
		}
		sourceType() {
			return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
		}
		_parse(input) {
			const { status, ctx } = this._processInputParams(input);
			const effect = this._def.effect || null;
			const checkCtx = {
				addIssue: (arg) => {
					addIssueToContext(ctx, arg);
					if (arg.fatal) status.abort();
					else status.dirty();
				},
				get path() {
					return ctx.path;
				}
			};
			checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
			if (effect.type === "preprocess") {
				const processed = effect.transform(ctx.data, checkCtx);
				if (ctx.common.async) return Promise.resolve(processed).then(async (processed) => {
					if (status.value === "aborted") return INVALID;
					const result = await this._def.schema._parseAsync({
						data: processed,
						path: ctx.path,
						parent: ctx
					});
					if (result.status === "aborted") return INVALID;
					if (result.status === "dirty") return DIRTY(result.value);
					if (status.value === "dirty") return DIRTY(result.value);
					return result;
				});
				else {
					if (status.value === "aborted") return INVALID;
					const result = this._def.schema._parseSync({
						data: processed,
						path: ctx.path,
						parent: ctx
					});
					if (result.status === "aborted") return INVALID;
					if (result.status === "dirty") return DIRTY(result.value);
					if (status.value === "dirty") return DIRTY(result.value);
					return result;
				}
			}
			if (effect.type === "refinement") {
				const executeRefinement = (acc) => {
					const result = effect.refinement(acc, checkCtx);
					if (ctx.common.async) return Promise.resolve(result);
					if (result instanceof Promise) throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
					return acc;
				};
				if (ctx.common.async === false) {
					const inner = this._def.schema._parseSync({
						data: ctx.data,
						path: ctx.path,
						parent: ctx
					});
					if (inner.status === "aborted") return INVALID;
					if (inner.status === "dirty") status.dirty();
					executeRefinement(inner.value);
					return {
						status: status.value,
						value: inner.value
					};
				} else return this._def.schema._parseAsync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx
				}).then((inner) => {
					if (inner.status === "aborted") return INVALID;
					if (inner.status === "dirty") status.dirty();
					return executeRefinement(inner.value).then(() => {
						return {
							status: status.value,
							value: inner.value
						};
					});
				});
			}
			if (effect.type === "transform") {
				if (ctx.common.async === false) {
					const base = this._def.schema._parseSync({
						data: ctx.data,
						path: ctx.path,
						parent: ctx
					});
					if (!isValid(base)) return INVALID;
					const result = effect.transform(base.value, checkCtx);
					if (result instanceof Promise) throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
					return {
						status: status.value,
						value: result
					};
				} else return this._def.schema._parseAsync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx
				}).then((base) => {
					if (!isValid(base)) return INVALID;
					return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
						status: status.value,
						value: result
					}));
				});
			}
			util.assertNever(effect);
		}
	};
	ZodEffects.create = (schema, effect, params) => {
		return new ZodEffects({
			schema,
			typeName: ZodFirstPartyTypeKind.ZodEffects,
			effect,
			...processCreateParams(params)
		});
	};
	ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
		return new ZodEffects({
			schema,
			effect: {
				type: "preprocess",
				transform: preprocess
			},
			typeName: ZodFirstPartyTypeKind.ZodEffects,
			...processCreateParams(params)
		});
	};
	var ZodOptional = class extends ZodType {
		_parse(input) {
			if (this._getType(input) === ZodParsedType.undefined) return OK(void 0);
			return this._def.innerType._parse(input);
		}
		unwrap() {
			return this._def.innerType;
		}
	};
	ZodOptional.create = (type, params) => {
		return new ZodOptional({
			innerType: type,
			typeName: ZodFirstPartyTypeKind.ZodOptional,
			...processCreateParams(params)
		});
	};
	var ZodNullable = class extends ZodType {
		_parse(input) {
			if (this._getType(input) === ZodParsedType.null) return OK(null);
			return this._def.innerType._parse(input);
		}
		unwrap() {
			return this._def.innerType;
		}
	};
	ZodNullable.create = (type, params) => {
		return new ZodNullable({
			innerType: type,
			typeName: ZodFirstPartyTypeKind.ZodNullable,
			...processCreateParams(params)
		});
	};
	var ZodDefault = class extends ZodType {
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			let data = ctx.data;
			if (ctx.parsedType === ZodParsedType.undefined) data = this._def.defaultValue();
			return this._def.innerType._parse({
				data,
				path: ctx.path,
				parent: ctx
			});
		}
		removeDefault() {
			return this._def.innerType;
		}
	};
	ZodDefault.create = (type, params) => {
		return new ZodDefault({
			innerType: type,
			typeName: ZodFirstPartyTypeKind.ZodDefault,
			defaultValue: typeof params.default === "function" ? params.default : () => params.default,
			...processCreateParams(params)
		});
	};
	var ZodCatch = class extends ZodType {
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			const newCtx = {
				...ctx,
				common: {
					...ctx.common,
					issues: []
				}
			};
			const result = this._def.innerType._parse({
				data: newCtx.data,
				path: newCtx.path,
				parent: { ...newCtx }
			});
			if (isAsync(result)) return result.then((result) => {
				return {
					status: "valid",
					value: result.status === "valid" ? result.value : this._def.catchValue({
						get error() {
							return new ZodError(newCtx.common.issues);
						},
						input: newCtx.data
					})
				};
			});
			else return {
				status: "valid",
				value: result.status === "valid" ? result.value : this._def.catchValue({
					get error() {
						return new ZodError(newCtx.common.issues);
					},
					input: newCtx.data
				})
			};
		}
		removeCatch() {
			return this._def.innerType;
		}
	};
	ZodCatch.create = (type, params) => {
		return new ZodCatch({
			innerType: type,
			typeName: ZodFirstPartyTypeKind.ZodCatch,
			catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
			...processCreateParams(params)
		});
	};
	var ZodNaN = class extends ZodType {
		_parse(input) {
			if (this._getType(input) !== ZodParsedType.nan) {
				const ctx = this._getOrReturnCtx(input);
				addIssueToContext(ctx, {
					code: ZodIssueCode.invalid_type,
					expected: ZodParsedType.nan,
					received: ctx.parsedType
				});
				return INVALID;
			}
			return {
				status: "valid",
				value: input.data
			};
		}
	};
	ZodNaN.create = (params) => {
		return new ZodNaN({
			typeName: ZodFirstPartyTypeKind.ZodNaN,
			...processCreateParams(params)
		});
	};
	var ZodBranded = class extends ZodType {
		_parse(input) {
			const { ctx } = this._processInputParams(input);
			const data = ctx.data;
			return this._def.type._parse({
				data,
				path: ctx.path,
				parent: ctx
			});
		}
		unwrap() {
			return this._def.type;
		}
	};
	var ZodPipeline = class ZodPipeline extends ZodType {
		_parse(input) {
			const { status, ctx } = this._processInputParams(input);
			if (ctx.common.async) {
				const handleAsync = async () => {
					const inResult = await this._def.in._parseAsync({
						data: ctx.data,
						path: ctx.path,
						parent: ctx
					});
					if (inResult.status === "aborted") return INVALID;
					if (inResult.status === "dirty") {
						status.dirty();
						return DIRTY(inResult.value);
					} else return this._def.out._parseAsync({
						data: inResult.value,
						path: ctx.path,
						parent: ctx
					});
				};
				return handleAsync();
			} else {
				const inResult = this._def.in._parseSync({
					data: ctx.data,
					path: ctx.path,
					parent: ctx
				});
				if (inResult.status === "aborted") return INVALID;
				if (inResult.status === "dirty") {
					status.dirty();
					return {
						status: "dirty",
						value: inResult.value
					};
				} else return this._def.out._parseSync({
					data: inResult.value,
					path: ctx.path,
					parent: ctx
				});
			}
		}
		static create(a, b) {
			return new ZodPipeline({
				in: a,
				out: b,
				typeName: ZodFirstPartyTypeKind.ZodPipeline
			});
		}
	};
	var ZodReadonly = class extends ZodType {
		_parse(input) {
			const result = this._def.innerType._parse(input);
			const freeze = (data) => {
				if (isValid(data)) data.value = Object.freeze(data.value);
				return data;
			};
			return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
		}
		unwrap() {
			return this._def.innerType;
		}
	};
	ZodReadonly.create = (type, params) => {
		return new ZodReadonly({
			innerType: type,
			typeName: ZodFirstPartyTypeKind.ZodReadonly,
			...processCreateParams(params)
		});
	};
	ZodObject.lazycreate;
	var ZodFirstPartyTypeKind;
	(function(ZodFirstPartyTypeKind) {
		ZodFirstPartyTypeKind["ZodString"] = "ZodString";
		ZodFirstPartyTypeKind["ZodNumber"] = "ZodNumber";
		ZodFirstPartyTypeKind["ZodNaN"] = "ZodNaN";
		ZodFirstPartyTypeKind["ZodBigInt"] = "ZodBigInt";
		ZodFirstPartyTypeKind["ZodBoolean"] = "ZodBoolean";
		ZodFirstPartyTypeKind["ZodDate"] = "ZodDate";
		ZodFirstPartyTypeKind["ZodSymbol"] = "ZodSymbol";
		ZodFirstPartyTypeKind["ZodUndefined"] = "ZodUndefined";
		ZodFirstPartyTypeKind["ZodNull"] = "ZodNull";
		ZodFirstPartyTypeKind["ZodAny"] = "ZodAny";
		ZodFirstPartyTypeKind["ZodUnknown"] = "ZodUnknown";
		ZodFirstPartyTypeKind["ZodNever"] = "ZodNever";
		ZodFirstPartyTypeKind["ZodVoid"] = "ZodVoid";
		ZodFirstPartyTypeKind["ZodArray"] = "ZodArray";
		ZodFirstPartyTypeKind["ZodObject"] = "ZodObject";
		ZodFirstPartyTypeKind["ZodUnion"] = "ZodUnion";
		ZodFirstPartyTypeKind["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
		ZodFirstPartyTypeKind["ZodIntersection"] = "ZodIntersection";
		ZodFirstPartyTypeKind["ZodTuple"] = "ZodTuple";
		ZodFirstPartyTypeKind["ZodRecord"] = "ZodRecord";
		ZodFirstPartyTypeKind["ZodMap"] = "ZodMap";
		ZodFirstPartyTypeKind["ZodSet"] = "ZodSet";
		ZodFirstPartyTypeKind["ZodFunction"] = "ZodFunction";
		ZodFirstPartyTypeKind["ZodLazy"] = "ZodLazy";
		ZodFirstPartyTypeKind["ZodLiteral"] = "ZodLiteral";
		ZodFirstPartyTypeKind["ZodEnum"] = "ZodEnum";
		ZodFirstPartyTypeKind["ZodEffects"] = "ZodEffects";
		ZodFirstPartyTypeKind["ZodNativeEnum"] = "ZodNativeEnum";
		ZodFirstPartyTypeKind["ZodOptional"] = "ZodOptional";
		ZodFirstPartyTypeKind["ZodNullable"] = "ZodNullable";
		ZodFirstPartyTypeKind["ZodDefault"] = "ZodDefault";
		ZodFirstPartyTypeKind["ZodCatch"] = "ZodCatch";
		ZodFirstPartyTypeKind["ZodPromise"] = "ZodPromise";
		ZodFirstPartyTypeKind["ZodBranded"] = "ZodBranded";
		ZodFirstPartyTypeKind["ZodPipeline"] = "ZodPipeline";
		ZodFirstPartyTypeKind["ZodReadonly"] = "ZodReadonly";
	})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
	const stringType = ZodString.create;
	const numberType = ZodNumber.create;
	ZodNaN.create;
	ZodBigInt.create;
	const booleanType = ZodBoolean.create;
	ZodDate.create;
	ZodSymbol.create;
	ZodUndefined.create;
	const nullType = ZodNull.create;
	ZodAny.create;
	const unknownType = ZodUnknown.create;
	ZodNever.create;
	ZodVoid.create;
	const arrayType = ZodArray.create;
	const objectType = ZodObject.create;
	ZodObject.strictCreate;
	const unionType = ZodUnion.create;
	const discriminatedUnionType = ZodDiscriminatedUnion.create;
	ZodIntersection.create;
	const tupleType = ZodTuple.create;
	const recordType = ZodRecord.create;
	ZodMap.create;
	ZodSet.create;
	ZodFunction.create;
	ZodLazy.create;
	const literalType = ZodLiteral.create;
	const enumType = ZodEnum.create;
	ZodNativeEnum.create;
	ZodPromise.create;
	ZodEffects.create;
	ZodOptional.create;
	ZodNullable.create;
	ZodEffects.createWithPreprocess;
	ZodPipeline.create;
	//#endregion
	//#region ../shared/dist/protocol.js
	const PROTOCOL_VERSION_MCP = "2024-11-05";
	const DEFAULTS = {
		mcpPort: 39742,
		screenshotMaxEdge: 768,
		screenshotMaxEdgeCap: 2048,
		screenshotQuality: 90,
		screenshotFormat: "png"
	};
	objectType({
		code: enumType([
			"E_PLUGIN_DISCONNECTED",
			"E_SECRET_MISSING",
			"E_AUTH_FAILED",
			"E_PROTOCOL_MISMATCH",
			"E_TIMEOUT",
			"E_INVALID_PARAM",
			"E_UNKNOWN_PARAM",
			"E_UNSUPPORTED_FORMAT",
			"E_UNSUPPORTED_COMMAND",
			"E_SCOPE_DENIED",
			"E_PARTIAL_FORBIDDEN",
			"E_NOT_FOUND",
			"E_BLOCKBENCH_ERROR"
		]),
		message: stringType(),
		details: unknownType().optional()
	}).strict();
	function makeError(code, message, details) {
		return details === void 0 ? {
			code,
			message
		} : {
			code,
			message,
			details
		};
	}
	const VIEW_PRESETS = [
		"north",
		"south",
		"east",
		"west",
		"up",
		"down",
		"iso"
	];
	tupleType([
		numberType(),
		numberType(),
		numberType()
	]);
	arrayType(enumType([
		"geometry",
		"textures",
		"screenshots",
		"project_tabs",
		"texel_density",
		"model_json",
		"file_scope"
	]));
	function parseSemverParts(v) {
		const m = /^(\d+)\.(\d+)\.(\d+)/.exec(v.trim());
		if (!m) return [
			0,
			0,
			0
		];
		return [
			Number(m[1]),
			Number(m[2]),
			Number(m[3])
		];
	}
	const MIN_BLOCKBENCH_VERSION = "5.1.0";
	function isBlockbenchSupported(version) {
		const [a, b, c] = parseSemverParts(version);
		const [A, B, C] = parseSemverParts(MIN_BLOCKBENCH_VERSION);
		if (a !== A) return a > A;
		if (b !== B) return b > B;
		return c >= C;
	}
	//#endregion
	//#region ../shared/dist/contracts.js
	const number = numberType().finite();
	const size = number.int().min(1).max(8192);
	const name = stringType().min(1);
	const vec2 = tupleType([number, number]);
	const vec3 = tupleType([
		number,
		number,
		number
	]);
	const rect = tupleType([
		number,
		number,
		number,
		number
	]);
	const face = enumType([
		"north",
		"south",
		"east",
		"west",
		"up",
		"down"
	]);
	const faceRef = objectType({
		cube: name,
		face
	}).strict();
	const bool = booleanType().optional();
	const turn = unionType([
		literalType(0),
		literalType(90),
		literalType(180),
		literalType(270)
	]);
	const surface = objectType({
		uv: rect.optional(),
		rotation: turn.optional(),
		texture: unionType([
			name,
			literalType(false),
			nullType()
		]).optional(),
		cullface: unionType([face, literalType("")]).optional(),
		tint: number.int().optional(),
		material_name: stringType().optional(),
		enabled: bool
	}).strict();
	const node = {
		parent: name.optional(),
		origin: vec3.optional(),
		rotation: vec3.optional(),
		visibility: bool,
		export: bool,
		color: number.int().nonnegative().optional()
	};
	const cube = {
		stretch: vec3.optional(),
		inflate: number.optional(),
		box_uv: bool,
		uv_offset: vec2.optional(),
		mirror_uv: bool,
		autouv: number.int().min(0).max(2).optional(),
		shade: bool,
		rescale: bool,
		texture: unionType([
			name,
			literalType(false),
			nullType()
		]).optional(),
		faces: objectType({
			north: surface.optional(),
			south: surface.optional(),
			east: surface.optional(),
			west: surface.optional(),
			up: surface.optional(),
			down: surface.optional()
		}).strict().optional()
	};
	const operation = discriminatedUnionType("op", [
		objectType({
			op: literalType("create_group"),
			id: name.optional(),
			name,
			...node
		}).strict(),
		objectType({
			op: literalType("create_cube"),
			id: name.optional(),
			name,
			...node,
			...cube,
			from: vec3,
			to: vec3
		}).strict(),
		objectType({
			op: literalType("update"),
			ref: name,
			name: name.optional(),
			...node,
			...cube,
			from: vec3.optional(),
			to: vec3.optional()
		}).strict(),
		objectType({
			op: literalType("set_face"),
			ref: name,
			face,
			...surface.shape
		}).strict(),
		objectType({
			op: literalType("delete"),
			ref: name
		}).strict()
	]);
	const color = name.nullable();
	const xy = {
		x: number.int(),
		y: number.int()
	};
	const paintOpSchema = discriminatedUnionType("type", [
		objectType({
			type: literalType("fill"),
			color
		}).strict(),
		objectType({
			type: literalType("rect"),
			...xy,
			width: size,
			height: size,
			color
		}).strict(),
		objectType({
			type: literalType("ellipse"),
			...xy,
			width: size,
			height: size,
			color
		}).strict(),
		objectType({
			type: literalType("line"),
			...xy,
			x2: number.int(),
			y2: number.int(),
			width: size.optional(),
			color
		}).strict(),
		objectType({
			type: literalType("pixels"),
			pixels: arrayType(objectType({
				...xy,
				color
			}).strict()).min(1)
		}).strict(),
		objectType({
			type: literalType("grid"),
			rows: arrayType(name).min(1),
			palette: recordType(color)
		}).strict(),
		objectType({
			type: literalType("replace"),
			from: name,
			to: color,
			tolerance: number.min(0).max(255).optional()
		}).strict(),
		objectType({
			type: literalType("flood"),
			...xy,
			color,
			tolerance: number.min(0).max(255).optional(),
			diagonal: bool
		}).strict(),
		objectType({
			type: literalType("copy"),
			source: faceRef,
			flip_x: bool,
			flip_y: bool
		}).strict(),
		objectType({
			type: literalType("transform"),
			operation: enumType([
				"flip_x",
				"flip_y",
				"rotate_90",
				"rotate_180",
				"rotate_270"
			])
		}).strict()
	]);
	//#endregion
	//#region ../shared/dist/schema.js
	function zodToJsonSchemaSafe(input) {
		const convert = zodToJsonSchemaSafe;
		const d = input._def;
		let result;
		switch (d.typeName) {
			case "ZodObject": {
				const properties = {};
				const required = [];
				for (const [key, field] of Object.entries(d.shape())) {
					properties[key] = convert(field);
					if (!field.isOptional()) required.push(key);
				}
				result = {
					type: "object",
					properties,
					additionalProperties: d.unknownKeys !== "strict"
				};
				if (required.length) result.required = required;
				break;
			}
			case "ZodTuple": {
				const items = d.items.map(convert);
				if (!items.length || d.rest || items.some((v) => JSON.stringify(v) !== JSON.stringify(items[0]))) throw new Error("Only homogeneous fixed-length MCP tuples are supported.");
				result = {
					type: "array",
					items: items[0],
					minItems: items.length,
					maxItems: items.length
				};
				break;
			}
			case "ZodArray":
				result = {
					type: "array",
					items: convert(d.type)
				};
				if (d.minLength) result.minItems = d.minLength.value;
				if (d.maxLength) result.maxItems = d.maxLength.value;
				if (d.exactLength) result.minItems = result.maxItems = d.exactLength.value;
				break;
			case "ZodString":
				result = { type: "string" };
				for (const c of d.checks) {
					if (c.kind === "min") result.minLength = c.value;
					if (c.kind === "max") result.maxLength = c.value;
				}
				break;
			case "ZodNumber":
				result = { type: "number" };
				for (const c of d.checks) {
					if (c.kind === "int") result.type = "integer";
					if (c.kind === "min") result[c.inclusive ? "minimum" : "exclusiveMinimum"] = c.value;
					if (c.kind === "max") result[c.inclusive ? "maximum" : "exclusiveMaximum"] = c.value;
				}
				break;
			case "ZodBoolean":
				result = { type: "boolean" };
				break;
			case "ZodNull":
				result = { type: "null" };
				break;
			case "ZodLiteral":
				result = {
					type: typeof d.value,
					enum: [d.value]
				};
				break;
			case "ZodEnum":
				result = {
					type: "string",
					enum: d.values
				};
				break;
			case "ZodRecord":
				result = {
					type: "object",
					additionalProperties: convert(d.valueType)
				};
				break;
			case "ZodDiscriminatedUnion":
			case "ZodUnion":
				result = { anyOf: d.options.map(convert) };
				break;
			case "ZodOptional":
				result = convert(d.innerType);
				break;
			case "ZodNullable":
				result = { anyOf: [convert(d.innerType), { type: "null" }] };
				break;
			case "ZodUnknown":
				result = {};
				break;
			default: throw new Error("Unsupported Zod contract: " + d.typeName);
		}
		if (input.description) result.description = input.description;
		return result;
	}
	//#endregion
	//#region ../shared/dist/catalogue.js
	const opt = name.optional();
	const flag = booleanType().optional();
	const names = arrayType(name).min(1);
	const axis = enumType([
		"x",
		"y",
		"z"
	]);
	const edge = number.int().min(16).max(DEFAULTS.screenshotMaxEdgeCap).optional();
	const meta = {
		name: opt,
		geometry_name: opt,
		texture_width: size.optional(),
		texture_height: size.optional()
	};
	const io = {
		path: name,
		overwrite: flag
	};
	const modelType = enumType(["project", "java_block"]);
	const uvMode = enumType([
		"box",
		"face",
		"auto"
	]).optional();
	const tex = { texture: opt };
	const crop = {
		face: faceRef.optional(),
		rect: rect.optional()
	};
	const page = {
		offset: number.int().nonnegative().optional(),
		limit: number.int().min(1).max(5e3).optional()
	};
	const project = { project_id: name.describe("Optional active project UUID guard. Summary and element reads also accept inactive tabs.").optional() };
	const specs = [];
	function tool(group, id, description, shape = {}, mutation = false) {
		specs.push({
			group,
			name: id,
			description,
			params: objectType(shape).strict(),
			mutation
		});
	}
	tool("project", "health", "Server, Blockbench version, active project and supported operations.");
	tool("project", "list_formats", "Installed model formats, codecs and UV capabilities.");
	tool("project", "list_projects", "Open tabs with stable UUIDs, format, name and active state.");
	tool("project", "switch_project", "Select an existing tab by UUID.", { project_id: name }, true);
	tool("project", "create_project", "Create a new tab. Texture dimensions are UV canvas units.", {
		format: name,
		uv_mode: uvMode,
		...meta
	}, true);
	tool("project", "open_project", "Read a scoped .bbmodel or Java block JSON into a new tab. No overwrite.", {
		path: name,
		codec: modelType.optional()
	}, true);
	tool("project", "get_project_summary", "Project metadata, counts and optional outliner. Does not switch tabs.", {
		...project,
		outliner: flag
	});
	tool("project", "set_project_meta", "Edit metadata or resize the UV coordinate system while keeping atlas pixels.", {
		...project,
		...meta
	}, true);
	tool("project", "get_elements", "Groups and cubes with signed coordinates, pivots, per-face UVs, rotations and texture UUIDs. Optional paging.", {
		...project,
		refs: names.optional(),
		...page
	});
	tool("project", "get_model_json", "Compile a project (.bbmodel), Java block or active JSON codec in memory. The project includes PNGs by default. Java bitmaps=true adds a separate resource-to-PNG map.", {
		...project,
		codec: enumType([
			"project",
			"java_block",
			"active"
		]).optional(),
		bitmaps: flag
	});
	tool("project", "apply_model_json", "Import project or Java JSON into a new tab (default), or merge via native undo in the active tab. External images require a scoped file.", {
		...project,
		mode: enumType(["new", "merge"]).optional(),
		codec: modelType,
		model: recordType(unknownType()),
		bitmaps: recordType(name).optional(),
		name: opt,
		dry_run: flag
	}, true);
	tool("project", "save_project", "Save a .bbmodel copy including textures in the approved directory.", {
		...project,
		...io
	}, true);
	tool("project", "export_model", "Write a scoped export using an installed codec (defaults to active format).", {
		...project,
		...io,
		codec: opt,
		options: recordType(unknownType()).optional()
	}, true);
	tool("project", "project_scope", "Inspect, request or revoke the user-approved file directory for this session.", {
		action: enumType([
			"get",
			"request",
			"revoke"
		]),
		path: opt,
		reason: opt
	}, true);
	tool("geometry", "apply_operations", "Ordered create_group, create_cube, update, set_face and delete operations in one undo. Reference UUIDs, unique names or earlier local ids. Parent root detaches. texture=null disables a face, false clears its assignment. dry_run validates without writing.", {
		...project,
		operations: arrayType(operation).min(1).max(1e4),
		undo_label: opt,
		dry_run: flag
	}, true);
	tool("geometry", "transform_elements", "Transform subtrees in parent space. Angles in degrees. A mirror reflects in place about pivot along the named axis.", {
		...project,
		refs: names,
		translate: vec3.optional(),
		rotate: vec3.optional(),
		scale: vec3.optional(),
		pivot: vec3.optional(),
		mirror: axis.optional(),
		dry_run: flag
	}, true);
	tool("geometry", "duplicate_elements", "Copy entire cube/group subtrees, preserving face data. count counts copies. offset and rotate are per-copy steps around pivot. Optional mirror.", {
		...project,
		refs: names,
		count: number.int().min(1).max(512).optional(),
		offset: vec3.optional(),
		rotate: vec3.optional(),
		pivot: vec3.optional(),
		mirror: axis.optional(),
		parent: opt,
		suffix: opt,
		dry_run: flag
	}, true);
	tool("geometry", "measure_model", "World bounds, dimensions and volume statistics, optionally restricted to named subtrees.", {
		...project,
		refs: names.optional()
	});
	tool("analysis", "check_model", "Technical findings with severity and evidence. auto follows project format. Profiles and per-code severity overrides never change geometry.", {
		...project,
		profile: enumType([
			"auto",
			"minecraft",
			"generic",
			"solid"
		]).optional(),
		rules: recordType(enumType([
			"off",
			"info",
			"warn",
			"error"
		])).optional(),
		...page
	});
	tool("analysis", "analyze_texel_density", "Measure actual per-face texels per local model unit. Separates patterned, solid, transparent and unknown samples. Optional expected density, relative tolerance, seam phase and frame index.", {
		...project,
		refs: names.optional(),
		expected: number.positive().optional(),
		tolerance: number.min(0).max(1).optional(),
		frame: number.int().nonnegative().optional(),
		include_hidden: flag,
		seams: flag,
		sample: flag,
		detail: enumType([
			"summary",
			"issues",
			"all"
		]).optional(),
		...page
	});
	tool("uv", "get_uv_layout", "UV units, shared regions and partial overlap by texture. Specify texture for a multi-atlas PNG.", {
		...project,
		...page,
		cubes: names.optional(),
		include_overlaps: flag,
		image: flag,
		...tex,
		max_edge: edge,
		labels: flag
	});
	tool("uv", "edit_uv", "Auto-map or pack cubes, or transform explicit faces. Texture filters existing faces. Packing repositions UVs without moving pixels.", {
		...project,
		action: enumType([
			"auto",
			"pack",
			"transform"
		]),
		cubes: names.optional(),
		mode: uvMode,
		...tex,
		padding: number.int().min(0).optional(),
		auto_resize: flag,
		preserve_others: flag,
		power_of_two: flag,
		max_size: size.optional(),
		faces: arrayType(faceRef).min(1).optional(),
		translate: vec2.optional(),
		scale: vec2.optional(),
		pivot: vec2.optional(),
		rotate: enumType([
			"0",
			"90",
			"180",
			"270"
		]).optional(),
		clamp_to_texture: flag
	}, true);
	tool("texture", "list_textures", "Texture IDs, bitmap and UV sizes and animation frame information.", project);
	tool("texture", "ensure_texture", "Find or create a texture by name without replacing its pixels.", {
		...project,
		name,
		width: size.optional(),
		height: size.optional(),
		fill: opt
	}, true);
	tool("texture", "assign_texture", "Assign a texture to cubes or selected faces.", {
		...project,
		texture: name,
		cubes: names,
		faces: arrayType(face).min(1).optional()
	}, true);
	tool("texture", "get_texture", "Read an atlas PNG, face, or [x,y,width,height] pixel region. Output as image, RGBA hex rows or revision only.", {
		...project,
		...tex,
		...crop,
		output: enumType([
			"image",
			"pixels",
			"revision"
		]).optional(),
		max_edge: edge,
		frame: number.int().nonnegative().optional()
	});
	tool("texture", "edit_texture", "Apply ordered pixel edits to a single bitmap in one undo step. Each edit targets the atlas, a face or a [x,y,width,height] region. Coordinates are local pixel indices. null clears a pixel.", {
		...project,
		...tex,
		expected_revision: opt,
		frame: number.int().nonnegative().optional(),
		edits: arrayType(objectType({
			...crop,
			ops: arrayType(paintOpSchema).min(1)
		}).strict()).min(1)
	}, true);
	tool("texture", "analyze_texture", "Color counts, transparency and revision of an atlas or face.", {
		...project,
		...tex,
		...crop,
		max_colors: number.int().min(1).max(4096).optional(),
		frame: number.int().nonnegative().optional()
	});
	tool("texture", "resize_texture", "Nearest-neighbor bitmap resize. Optionally rescale the project UV canvas and coordinates.", {
		...project,
		...tex,
		width: size,
		height: size,
		rescale_uvs: flag
	}, true);
	tool("texture", "texture_png", "Import or export a scoped PNG. Import leaves UV coordinates unchanged by default.", {
		...project,
		...io,
		...tex,
		action: enumType(["import", "export"]),
		name: opt,
		expected_revision: opt
	}, true);
	tool("view", "capture_views", "Native selected viewport by default. Set views for framed orthographic shots. display uses an active slot or temporarily previews a specified slot. Optional unlit, solid or wireframe render.", {
		...project,
		mode: enumType([
			"viewport",
			"orthographic",
			"display",
			"unlit",
			"solid",
			"wireframe"
		]).optional(),
		slot: enumType([
			"gui",
			"firstperson_righthand",
			"firstperson_lefthand",
			"thirdperson_righthand",
			"thirdperson_lefthand",
			"head",
			"ground",
			"fixed"
		]).optional(),
		views: arrayType(enumType(VIEW_PRESETS)).min(1).max(7).optional(),
		max_edge: edge,
		format: enumType(["png", "jpeg"]).optional(),
		quality: number.int().min(1).max(100).optional(),
		silhouette: flag
	});
	tool("view", "set_camera_angle", "Change only the selected preview camera, by preset or by position and target.", {
		...project,
		preset: enumType(VIEW_PRESETS).optional(),
		position: vec3.optional(),
		target: vec3.optional()
	}, true);
	tool("view", "reference_images", "Manage session reference images. Compare returns silhouette overlap and a composite image.", {
		...project,
		action: enumType([
			"load",
			"list",
			"get",
			"clear",
			"compare"
		]),
		name: opt,
		path: opt,
		data_url: opt,
		id: opt,
		view: enumType(VIEW_PRESETS).optional(),
		alpha_threshold: number.int().min(0).max(255).optional()
	}, true);
	tool("history", "undo", "Undo one editor edit in the active tab.", project, true);
	tool("history", "redo", "Redo one editor edit in the active tab.", project, true);
	const TOOL_SPECS = Object.fromEntries(specs.map((s) => [s.name, s]));
	const TOOL_NAMES = specs.map((s) => s.name);
	[...new Set(specs.map((s) => s.group))];
	function listToolsPayload() {
		return specs.map(({ name, description, params }) => ({
			name,
			description,
			inputSchema: zodToJsonSchemaSafe(params)
		}));
	}
	//#endregion
	//#region ../shared/dist/pure/vec.js
	const RAD = Math.PI / 180;
	function rotatePoint(point, pivot, rotation) {
		let [x, y, z] = [
			point[0] - pivot[0],
			point[1] - pivot[1],
			point[2] - pivot[2]
		];
		for (let axis = 0; axis < 3; axis += 1) {
			const degrees = rotation[axis] ?? 0;
			if (degrees === 0) continue;
			const r = degrees * RAD;
			const c = Math.cos(r);
			const s = Math.sin(r);
			if (axis === 0) [y, z] = [y * c - z * s, y * s + z * c];
			else if (axis === 1) [x, z] = [x * c + z * s, -x * s + z * c];
			else [x, y] = [x * c - y * s, x * s + y * c];
		}
		return [
			x + pivot[0],
			y + pivot[1],
			z + pivot[2]
		];
	}
	function composeRotation(current, delta) {
		const columns = [
			[
				1,
				0,
				0
			],
			[
				0,
				1,
				0
			],
			[
				0,
				0,
				1
			]
		].map((axis) => rotatePoint(rotatePoint(axis, [
			0,
			0,
			0
		], current), [
			0,
			0,
			0
		], delta));
		const pitch = Math.asin(Math.max(-1, Math.min(1, -columns[0][2])));
		const regular = Math.abs(Math.cos(pitch)) > 1e-8;
		return [
			regular ? Math.atan2(columns[1][2], columns[2][2]) * 180 / Math.PI : 0,
			pitch * 180 / Math.PI,
			(regular ? Math.atan2(columns[0][1], columns[0][0]) : Math.atan2(-columns[1][0], columns[1][1])) * (180 / Math.PI)
		];
	}
	function boundsOfPoints(points) {
		if (!points.length) return {
			min: [
				0,
				0,
				0
			],
			max: [
				0,
				0,
				0
			]
		};
		return {
			min: [
				0,
				1,
				2
			].map((i) => Math.min(...points.map((p) => p[i]))),
			max: [
				0,
				1,
				2
			].map((i) => Math.max(...points.map((p) => p[i])))
		};
	}
	function signedExtent(cube) {
		return [
			0,
			1,
			2
		].map((i) => (cube.to[i] - cube.from[i] + 2 * (cube.inflate ?? 0)) * (cube.stretch?.[i] ?? 1) * (cube.meshScale?.[i] ?? 1));
	}
	function localCenter(cube) {
		return [
			0,
			1,
			2
		].map((i) => {
			const pivot = cube.origin?.[i] ?? 0;
			return pivot + ((cube.from[i] + cube.to[i]) / 2 - pivot) * (cube.meshScale?.[i] ?? 1);
		});
	}
	function boxCorners(cube) {
		const center = localCenter(cube), extent = signedExtent(cube);
		return Array.from({ length: 8 }, (_, k) => center.map((c, i) => c + (k & 1 << i ? .5 : -.5) * extent[i]));
	}
	function geometricVolume(cube) {
		return Math.abs(signedExtent(cube).reduce((a, b) => a * b, 1));
	}
	//#endregion
	//#region ../shared/dist/pure/color.js
	function clamp8(n) {
		return Math.max(0, Math.min(255, Math.round(n)));
	}
	const NAMED = {
		white: "#ffffff",
		black: "#000000",
		gray: "#808080",
		grey: "#808080",
		red: "#ff0000",
		green: "#008000",
		blue: "#0000ff"
	};
	function parseColor(input) {
		const s = input.trim().toLowerCase();
		const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s);
		if (hex3) return [
			parseInt(hex3[1] + hex3[1], 16),
			parseInt(hex3[2] + hex3[2], 16),
			parseInt(hex3[3] + hex3[3], 16),
			255
		];
		const hex6 = /^#?([0-9a-f]{6})$/.exec(s);
		if (hex6) {
			const n = parseInt(hex6[1], 16);
			return [
				n >> 16 & 255,
				n >> 8 & 255,
				n & 255,
				255
			];
		}
		const hex8 = /^#?([0-9a-f]{8})$/.exec(s);
		if (hex8) {
			const n = parseInt(hex8[1], 16);
			return [
				n >>> 24 & 255,
				n >>> 16 & 255,
				n >>> 8 & 255,
				n & 255
			];
		}
		const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(s);
		if (rgb) return [
			clamp8(Number(rgb[1])),
			clamp8(Number(rgb[2])),
			clamp8(Number(rgb[3])),
			rgb[4] === void 0 ? 255 : clamp8(Number(rgb[4]) * 255)
		];
		const named = Object.hasOwn(NAMED, s) ? NAMED[s] : void 0;
		if (named) return parseColor(named);
		return null;
	}
	function toHex(rgba) {
		return `#${rgba.map((v) => clamp8(v).toString(16).padStart(2, "0")).join("")}`;
	}
	//#endregion
	//#region ../shared/dist/pure/uv.js
	const FACE_NAMES = [
		"north",
		"south",
		"east",
		"west",
		"up",
		"down"
	];
	function cubeExtent(from, to) {
		return {
			w: Math.max(1, Math.ceil(Math.abs(to[0] - from[0]))),
			h: Math.max(1, Math.ceil(Math.abs(to[1] - from[1]))),
			d: Math.max(1, Math.ceil(Math.abs(to[2] - from[2])))
		};
	}
	function faceFootprint(extent, face) {
		if (face === "up" || face === "down") return [extent.w, extent.d];
		if (face === "east" || face === "west") return [extent.d, extent.h];
		return [extent.w, extent.h];
	}
	function resolveFaceSpace(uv, rotationRaw) {
		const safe = uv && uv.length >= 4 ? uv.slice(0, 4) : [
			0,
			0,
			1,
			1
		];
		const rotation = [
			0,
			90,
			180,
			270
		].includes(rotationRaw ?? 0) ? rotationRaw : 0;
		const atlasW = Math.max(1, Math.round(Math.abs(safe[2] - safe[0])));
		const atlasH = Math.max(1, Math.round(Math.abs(safe[3] - safe[1])));
		const quarterTurn = rotation === 90 || rotation === 270;
		return {
			width: quarterTurn ? atlasH : atlasW,
			height: quarterTurn ? atlasW : atlasH,
			uv: safe,
			rotation
		};
	}
	function rotateLocal(u, v, rotation) {
		if (rotation === 90) return [v, 1 - u];
		if (rotation === 180) return [1 - u, 1 - v];
		if (rotation === 270) return [1 - v, u];
		return [u, v];
	}
	function faceLocalToAtlas(space, x, y) {
		const [u, v] = rotateLocal((x + .5) / space.width, (y + .5) / space.height, space.rotation);
		return [Math.floor(space.uv[0] + (space.uv[2] - space.uv[0]) * u), Math.floor(space.uv[1] + (space.uv[3] - space.uv[1]) * v)];
	}
	function textureRef(value) {
		if (value === null || value === void 0 || value === false) return null;
		if (typeof value === "string" || typeof value === "number") return String(value);
		if (typeof value === "object") {
			const rec = value;
			if (typeof rec.uuid === "string") return rec.uuid;
			if (typeof rec.name === "string") return rec.name;
			return "assigned";
		}
		return "assigned";
	}
	function collectUvIslands(cubes, textureWidth, textureHeight, canvases = new Map()) {
		const islands = [];
		for (const cube of cubes) {
			const [w, h, d] = signedExtent(cube).map(Math.abs);
			for (const faceName of FACE_NAMES) {
				const face = cube.faces?.[faceName];
				if (!face?.uv || face.uv.length !== 4 || !face.uv.every(Number.isFinite) || face.texture === null || face.enabled === false || Math.min(...faceFootprint({
					w,
					h,
					d
				}, faceName)) < 1e-6) continue;
				const texture = textureRef(face.texture);
				const canvas = texture ? canvases.get(texture) : void 0;
				const uv = face.uv.slice(0, 4);
				const bounds = [
					Math.min(uv[0], uv[2]),
					Math.min(uv[1], uv[3]),
					Math.max(uv[0], uv[2]),
					Math.max(uv[1], uv[3])
				];
				const uvSize = [bounds[2] - bounds[0], bounds[3] - bounds[1]];
				islands.push({
					cube: cube.name,
					cube_uuid: cube.uuid,
					face: faceName,
					uv,
					bounds,
					uv_size: uvSize,
					flip_x: uv[2] < uv[0],
					flip_y: uv[3] < uv[1],
					rotation: typeof face.rotation === "number" ? face.rotation : 0,
					texture,
					out_of_bounds: bounds[0] < 0 || bounds[1] < 0 || bounds[2] > (canvas?.uvWidth ?? textureWidth) || bounds[3] > (canvas?.uvHeight ?? textureHeight)
				});
			}
		}
		return islands;
	}
	function findUvOverlaps(islands, maxResults = 500) {
		const sheets = new Map();
		const pairs = [];
		const ref = (i) => [i.cube_uuid, i.face];
		const shared = new Map();
		let partial = 0, comparisons = 0;
		const eps = 1e-5;
		for (const island of islands) {
			const texture = island.texture;
			if (!texture || island.uv_size.some((x) => x <= eps)) continue;
			if (!sheets.has(texture)) sheets.set(texture, new Map());
			const groups = sheets.get(texture);
			const key = island.bounds.join(",");
			const group = groups.get(key);
			if (group) {
				group.count++;
				if (group.count === 2) shared.set(group, island);
			} else groups.set(key, {
				island,
				count: 1
			});
		}
		for (const [region, other] of shared) {
			if (pairs.length >= maxResults) break;
			pairs.push({
				kind: "shared",
				texture: region.island.texture,
				a: ref(region.island),
				b: ref(other),
				count: region.count
			});
		}
		scan: for (const [texture, groups] of sheets) {
			const sorted = [...groups.values()].map((g) => g.island).sort((a, b) => a.bounds[0] - b.bounds[0]);
			for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length && sorted[j].bounds[0] < sorted[i].bounds[2] - eps; j++) {
				if (++comparisons > 5e5) break scan;
				const a = sorted[i], b = sorted[j];
				if (a.bounds[3] <= b.bounds[1] + eps || b.bounds[3] <= a.bounds[1] + eps) continue;
				partial++;
				if (pairs.length < maxResults) pairs.push({
					kind: "partial",
					texture,
					a: ref(a),
					b: ref(b)
				});
			}
		}
		return {
			pairs,
			shared: shared.size,
			partial,
			truncated: comparisons > 5e5 || shared.size + partial > pairs.length
		};
	}
	function shelfPlace(shelf, w, h, texW, pad) {
		if (shelf.x + w > texW && shelf.x > 0) {
			shelf.x = 0;
			shelf.y += shelf.rowH + pad;
			shelf.rowH = 0;
		}
		const x = shelf.x;
		const y = shelf.y;
		shelf.x += w + pad;
		shelf.rowH = Math.max(shelf.rowH, h);
		shelf.maxX = Math.max(shelf.maxX, x + w);
		shelf.maxY = Math.max(shelf.maxY, shelf.y + shelf.rowH);
		return [x, y];
	}
	function planUvPack(cubes, opts) {
		const pad = opts.padding ?? 1;
		const shelf = {
			x: 0,
			y: opts.startY ?? 0,
			rowH: 0,
			maxX: 0,
			maxY: opts.startY ?? 0
		};
		if (opts.mode === "box") {
			const items = cubes.map((cube) => {
				const e = cubeExtent(cube.from, cube.to);
				return {
					cube,
					fw: 2 * (e.w + e.d),
					fh: e.h + e.d
				};
			}).sort((a, b) => b.fh - a.fh || b.fw - a.fw);
			const placed = [];
			for (const it of items) {
				const [x, y] = shelfPlace(shelf, it.fw, it.fh, opts.texW, pad);
				placed.push({
					uuid: it.cube.uuid,
					name: it.cube.name,
					uv_offset: [x, y]
				});
			}
			return {
				mode: "box",
				items: placed,
				used: [shelf.maxX, shelf.maxY]
			};
		}
		const items = [];
		for (const cube of cubes) {
			const e = cubeExtent(cube.from, cube.to);
			for (const face of FACE_NAMES) {
				if (cube.faces && cube.faces[face] === void 0) continue;
				let [fw, fh] = faceFootprint(e, face);
				if ((cube.faces?.[face] ?? 0) % 180) [fw, fh] = [fh, fw];
				items.push({
					cube,
					face,
					fw,
					fh
				});
			}
		}
		items.sort((a, b) => b.fh - a.fh || b.fw - a.fw);
		const byCube = new Map();
		for (const it of items) {
			const [x, y] = shelfPlace(shelf, it.fw, it.fh, opts.texW, pad);
			let entry = byCube.get(it.cube.uuid);
			if (!entry) {
				entry = {
					uuid: it.cube.uuid,
					name: it.cube.name,
					faces: []
				};
				byCube.set(it.cube.uuid, entry);
			}
			const uv = [
				x,
				y,
				x + it.fw,
				y + it.fh
			];
			entry.faces.push({
				face: it.face,
				uv
			});
		}
		return {
			mode: "face",
			items: [...byCube.values()],
			used: [shelf.maxX, shelf.maxY]
		};
	}
	function nextPowerOfTwo(value) {
		let result = 1;
		while (result < value) result *= 2;
		return result;
	}
	function resolveUvModeFromHints(hints) {
		if (hints.explicit === "box" || hints.explicit === "face") return hints.explicit;
		if (hints.formatId === "java_block") return "face";
		if (hints.formatId === "geckolib_model") return "box";
		if (typeof hints.projectBoxUv === "boolean") return hints.projectBoxUv ? "box" : "face";
		if (typeof hints.formatBoxUv === "boolean") return hints.formatBoxUv ? "box" : "face";
		const flags = hints.cubeBoxFlags ?? [];
		if (flags.length) return flags.filter(Boolean).length * 2 >= flags.length ? "box" : "face";
		return "box";
	}
	//#endregion
	//#region ../shared/dist/pure/audit.js
	function parentChain(element, byUuid) {
		const out = [];
		let parent = element.parent ? byUuid.get(element.parent) : void 0;
		let guard = 0;
		while (parent && guard < 512) {
			out.push(parent);
			parent = parent.parent ? byUuid.get(parent.parent) : void 0;
			guard += 1;
		}
		return out;
	}
	function worldBounds(element, byUuid) {
		if (!element.from || !element.to) {
			const p = element.origin;
			return {
				min: [...p],
				max: [...p]
			};
		}
		const parents = parentChain(element, byUuid);
		return boundsOfPoints(boxCorners(element).map((point) => {
			let next = rotatePoint(point, element.origin, element.rotation);
			for (const group of parents) next = rotatePoint(next, group.origin, group.rotation);
			return next;
		}));
	}
	function measureModel(elements, refs) {
		const byUuid = new Map(elements.map((e) => [e.uuid, e]));
		const byName = new Map(elements.map((e) => [e.name, e]));
		const selected = refs?.length ? refs.map((ref) => byUuid.get(ref) ?? byName.get(ref)).filter(Boolean) : elements.filter((e) => e.type === "cube");
		const descendants = (root) => {
			if (root.type === "cube") return [root];
			const out = [];
			const visit = (node) => {
				for (const child of elements) if (child.parent === node.uuid) {
					if (child.type === "cube") out.push(child);
					else visit(child);
				}
			};
			visit(root);
			return out;
		};
		const rows = selected.map((element) => {
			const cubes = descendants(element);
			const boxes = cubes.map((cube) => worldBounds(cube, byUuid));
			const min = boxes.length ? [
				0,
				1,
				2
			].map((i) => Math.min(...boxes.map((b) => b.min[i]))) : element.origin;
			const max = boxes.length ? [
				0,
				1,
				2
			].map((i) => Math.max(...boxes.map((b) => b.max[i]))) : element.origin;
			return {
				ref: element.uuid,
				name: element.name,
				type: element.type,
				cubes: cubes.length,
				min,
				max,
				size: min.map((v, i) => max[i] - v),
				center: min.map((v, i) => (v + max[i]) / 2),
				volume: cubes.reduce((sum, cube) => sum + geometricVolume(cube), 0)
			};
		});
		const boxes = rows.filter((row) => row.cubes > 0);
		const min = [
			0,
			1,
			2
		].map((i) => boxes.length ? Math.min(...boxes.map((row) => row.min[i])) : 0);
		const max = [
			0,
			1,
			2
		].map((i) => boxes.length ? Math.max(...boxes.map((row) => row.max[i])) : 0);
		const unique = new Set(selected.flatMap((el) => descendants(el).map((c) => c.uuid)));
		return {
			bounds: {
				min,
				max,
				size: min.map((v, i) => max[i] - v),
				center: min.map((v, i) => (v + max[i]) / 2)
			},
			cubes: unique.size,
			total_volume: elements.filter((e) => unique.has(e.uuid)).reduce((sum, cube) => sum + geometricVolume(cube), 0),
			elements: rows
		};
	}
	function silhouetteFromRgba(data, width, height, alphaThreshold = 8, luminanceThreshold = 245) {
		const mask = new Uint8Array(width * height);
		for (let i = 0; i < width * height; i += 1) {
			const alpha = data[i * 4 + 3];
			const luminance = data[i * 4] * .2126 + data[i * 4 + 1] * .7152 + data[i * 4 + 2] * .0722;
			mask[i] = alpha > alphaThreshold && luminance < luminanceThreshold ? 1 : 0;
		}
		return {
			width,
			height,
			mask
		};
	}
	function silhouetteBounds(s) {
		let minX = s.width;
		let minY = s.height;
		let maxX = -1;
		let maxY = -1;
		for (let y = 0; y < s.height; y += 1) for (let x = 0; x < s.width; x += 1) {
			if (!s.mask[y * s.width + x]) continue;
			minX = Math.min(minX, x);
			minY = Math.min(minY, y);
			maxX = Math.max(maxX, x);
			maxY = Math.max(maxY, y);
		}
		return maxX < 0 ? [
			0,
			0,
			0,
			0
		] : [
			minX,
			minY,
			maxX + 1,
			maxY + 1
		];
	}
	function compareSilhouettes(model, reference, gridSize = 64) {
		const normalize = (s) => {
			const [minX, minY, maxX, maxY] = silhouetteBounds(s);
			const w = Math.max(1, maxX - minX);
			const h = Math.max(1, maxY - minY);
			const out = new Uint8Array(gridSize * gridSize);
			for (let gy = 0; gy < gridSize; gy += 1) for (let gx = 0; gx < gridSize; gx += 1) {
				const sx = Math.min(s.width - 1, minX + Math.floor(gx / gridSize * w));
				const sy = Math.min(s.height - 1, minY + Math.floor(gy / gridSize * h));
				out[gy * gridSize + gx] = s.mask[sy * s.width + sx] ?? 0;
			}
			return out;
		};
		const a = normalize(model);
		const b = normalize(reference);
		let inter = 0;
		let union = 0;
		let refOnly = 0;
		let modelOnly = 0;
		for (let i = 0; i < a.length; i += 1) {
			const inA = a[i] === 1;
			const inB = b[i] === 1;
			if (inA && inB) inter += 1;
			if (inA || inB) union += 1;
			if (!inA && inB) refOnly += 1;
			if (inA && !inB) modelOnly += 1;
		}
		const match = union ? inter / union * 100 : 0;
		const boundsOf = (s) => {
			const [minX, minY, maxX, maxY] = silhouetteBounds(s);
			return {
				w: Math.max(1, maxX - minX),
				h: Math.max(1, maxY - minY)
			};
		};
		const mb = boundsOf(model);
		const rb = boundsOf(reference);
		const aspectDelta = (mb.w / mb.h - rb.w / rb.h) / (rb.w / rb.h) * 100;
		const refArea = Math.max(1, refOnly + inter);
		const modelArea = Math.max(1, modelOnly + inter);
		return {
			match_percent: Number(match.toFixed(1)),
			aspect_delta_pct: Number(aspectDelta.toFixed(1)),
			ref_only_pct: Number((refOnly / refArea * 100).toFixed(1)),
			model_only_pct: Number((modelOnly / modelArea * 100).toFixed(1)),
			grid_size: gridSize,
			model_mask: a,
			reference_mask: b
		};
	}
	function revisionFromPixels(data, width, height) {
		let hash = 2166136261;
		for (const value of data) {
			hash ^= value;
			hash = Math.imul(hash, 16777619) >>> 0;
		}
		for (const value of [
			width & 255,
			width >>> 8,
			height & 255,
			height >>> 8
		]) {
			hash ^= value;
			hash = Math.imul(hash, 16777619) >>> 0;
		}
		return `fnv1a32:${hash.toString(16).padStart(8, "0")}`;
	}
	//#endregion
	//#region ../shared/dist/pure/density.js
	const eps$1 = 1e-6;
	const round = (n) => Math.round(n * 1e6) / 1e6;
	const pair = (a, b) => [round(a), round(b)];
	const vector = (fn) => [
		fn(0),
		fn(1),
		fn(2)
	];
	const dot$1 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const sub = (a, b) => vector((i) => a[i] - b[i]);
	const fraction = (x) => Math.abs(x - Math.round(x));
	const axes = {
		north: [
			-1,
			-2,
			-3
		],
		south: [
			1,
			-2,
			3
		],
		west: [
			3,
			-2,
			-1
		],
		east: [
			-3,
			-2,
			1
		],
		up: [
			1,
			3,
			2
		],
		down: [
			1,
			-3,
			-2
		]
	};
	const index = (axis) => Math.abs(axis) - 1;
	function faceSize(cube, face) {
		const d = signedExtent(cube);
		return [Math.abs(d[index(axes[face][0])]), Math.abs(d[index(axes[face][1])])];
	}
	function atlasUv(uv, tex) {
		const x = tex.width / tex.uvWidth, h = tex.height / tex.frames, y = h / tex.uvHeight;
		return [
			uv[0] * x,
			uv[1] * y + h * tex.frame,
			uv[2] * x,
			uv[3] * y + h * tex.frame
		];
	}
	function classify(tex, uv, budget) {
		const x0 = Math.floor(Math.min(uv[0], uv[2]) + eps$1), x1 = Math.ceil(Math.max(uv[0], uv[2]) - eps$1);
		const y0 = Math.floor(Math.min(uv[1], uv[3]) + eps$1), y1 = Math.ceil(Math.max(uv[1], uv[3]) - eps$1);
		if (x1 <= x0 || y1 <= y0 || x0 < 0 || y0 < 0 || x1 > tex.width || y1 > tex.height || budget.remaining <= 0) return "unknown";
		const data = tex.pixels?.();
		if (!data || data.length < tex.width * tex.height * 4) return "unknown";
		let first = -1;
		for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
			if (--budget.remaining < 0) return "unknown";
			const i = (y * tex.width + x) * 4;
			const rgba = data[i + 3] ? data[i] * 16777216 + data[i + 1] * 65536 + data[i + 2] * 256 + data[i + 3] : 0;
			if (first < 0) first = rgba;
			else if (first !== rgba) return "patterned";
		}
		return first === 0 ? "transparent" : "solid";
	}
	function plane(cube, row, uv, turn, nodes) {
		const [u, v, w] = axes[row.face], d = signedExtent(cube);
		const p = localCenter(cube);
		for (const a of [
			u,
			v,
			w
		]) p[index(a)] += d[index(a)] * Math.sign(a) * (a === w ? .5 : -.5);
		const direction = (a) => vector((i) => i === index(a) ? Math.sign(a) * (d[i] < 0 ? -1 : 1) : 0);
		const tangents = [direction(u), direction(v)];
		let n = direction(w), origin = p;
		let node = cube;
		for (let k = 0; node && k < 512; k++) {
			origin = rotatePoint(origin, node.origin, node.rotation);
			n = rotatePoint(n, [
				0,
				0,
				0
			], node.rotation);
			for (let j = 0; j < 2; j++) tangents[j] = rotatePoint(tangents[j], [
				0,
				0,
				0
			], node.rotation);
			node = node.parent ? nodes.get(node.parent) : void 0;
		}
		const [a, b, c, e] = uv;
		const [s, t, l, r] = turn === 90 ? [
			e,
			a,
			b,
			c
		] : turn === 180 ? [
			c,
			e,
			a,
			b
		] : turn === 270 ? [
			b,
			c,
			e,
			a
		] : [
			a,
			b,
			c,
			e
		];
		return {
			row,
			p: origin,
			n,
			tangents,
			starts: [s, t],
			slopes: [(l - s) / row.size[0], (r - t) / row.size[1]]
		};
	}
	function seamPhase(a, b, tolerance) {
		if (a.row.uuid === b.row.uuid || dot$1(a.n, b.n) < .999999) return;
		const delta = sub(b.p, a.p);
		if (Math.abs(dot$1(delta, a.n)) > eps$1) return;
		for (let along = 0; along < 2; along++) {
			const across = 1 - along;
			const j = Math.abs(dot$1(b.tangents[0], a.tangents[along])) > .999999 ? 0 : 1;
			const sign = dot$1(b.tangents[j], a.tangents[along]);
			if (Math.abs(sign) < .999999) continue;
			const start = dot$1(delta, a.tangents[across]);
			const end = start + dot$1(b.tangents[1 - j], a.tangents[across]) * b.row.size[1 - j];
			if (Math.abs(Math.max(start, end)) > eps$1 && Math.abs(Math.min(start, end) - a.row.size[across]) > eps$1) continue;
			const lo = dot$1(delta, a.tangents[along]), hi = lo + sign * b.row.size[j];
			const x = Math.max(0, Math.min(lo, hi));
			if (Math.min(a.row.size[along], Math.max(lo, hi)) - x < eps$1) continue;
			const da = Math.abs(a.slopes[along]), db = Math.abs(b.slopes[j]);
			if (Math.abs(da - db) > Math.max(da, db) * tolerance + eps$1) continue;
			const pa = Math.sign(a.slopes[along]) * a.starts[along] + x * da;
			const pb = Math.sign(sign * b.slopes[j]) * b.starts[j] + (x - lo) * db;
			const diff = fraction(pa - pb);
			if (diff > 1e-4) return {
				a: [a.row.uuid, a.row.face],
				b: [b.row.uuid, b.row.face],
				offset_texels: round(diff)
			};
		}
	}
	function dominantDensity(distribution, tolerance) {
		if (!distribution.length) return null;
		const ordered = [...distribution].sort((a, b) => a[0] - b[0]);
		const weights = [0];
		for (const [, area] of ordered) weights.push(weights[weights.length - 1] + area);
		let l = 0, r = 0, best = 0, from = 0, to = 0, center = 0, ambiguous = false;
		for (const [d] of ordered) {
			while (l < ordered.length && ordered[l][0] < d * (1 - tolerance) - eps$1) l++;
			while (r < ordered.length && ordered[r][0] <= d * (1 + tolerance) + eps$1) r++;
			const area = weights[r] - weights[l];
			if (area > best + Number.EPSILON * Math.max(1, best) * 16) {
				best = area;
				from = l;
				to = r;
				center = d;
				ambiguous = false;
			} else if (Math.abs(area - best) <= Number.EPSILON * Math.max(1, best) * 16 && d - center > center * tolerance + eps$1) ambiguous = true;
		}
		if (ambiguous || !best) return null;
		for (let i = from; i < to; i++) if (weights[i + 1] - weights[from] >= best / 2) {
			const median = ordered[i][0];
			return distribution.find(([d]) => Math.abs(d - median) <= median * Math.min(tolerance, 1e-5))?.[0] ?? median;
		}
		return center;
	}
	function scanSeams(planes, tolerance) {
		const seams = [];
		const min = [
			Infinity,
			Infinity,
			Infinity
		], max = [
			-Infinity,
			-Infinity,
			-Infinity
		], total = [
			0,
			0,
			0
		];
		const boxes = planes.map((plane) => {
			const lo = [...plane.p], hi = [...plane.p];
			for (let i = 0; i < 3; i++) {
				for (let a = 0; a < 2; a++) {
					const d = plane.tangents[a][i] * plane.row.size[a];
					lo[i] += Math.min(0, d);
					hi[i] += Math.max(0, d);
				}
				min[i] = Math.min(min[i], lo[i]);
				max[i] = Math.max(max[i], hi[i]);
				total[i] += hi[i] - lo[i];
			}
			return {
				lo,
				hi,
				plane
			};
		});
		const score = (i) => (max[i] - min[i]) / (total[i] + eps$1);
		const axis = [
			0,
			1,
			2
		].sort((a, b) => score(b) - score(a))[0];
		boxes.sort((a, b) => a.lo[axis] - b.lo[axis]);
		let comparisons = 0, candidates = 0;
		for (let i = 0; i < boxes.length; i++) {
			const a = boxes[i];
			for (let j = i + 1; j < boxes.length && boxes[j].lo[axis] <= a.hi[axis] + eps$1; j++) {
				if (++candidates > 4e6) return {
					seams,
					seam_scan_truncated: true
				};
				const b = boxes[j];
				if (a.lo.some((x, k) => b.hi[k] + eps$1 < x || a.hi[k] + eps$1 < b.lo[k])) continue;
				if (++comparisons > 5e5 || seams.length >= 500) return {
					seams,
					seam_scan_truncated: true
				};
				const match = seamPhase(a.plane, b.plane, tolerance);
				if (match) seams.push(match);
			}
		}
		return {
			seams,
			seam_scan_truncated: false
		};
	}
	function analyzeTexelDensity(elements, sheets, options = {}) {
		const nodes = new Map(elements.map((e) => [e.uuid, e]));
		const textures = new Map(sheets.map((t) => [t.id, t]));
		const refs = new Set(options.refs ?? []);
		const rows = [], planes = [];
		const areas = new Map();
		const sampled = new Map();
		const budget = { remaining: 33554432 };
		const tolerance = options.tolerance ?? .05;
		const skipped = {
			hidden: 0,
			disabled: 0,
			degenerate: 0
		};
		for (const cube of elements) {
			if (cube.type !== "cube") continue;
			let hidden = false, selected = refs.size === 0, parent = cube;
			for (let k = 0; parent && k < 512; k++) {
				if (parent.visibility === false) hidden = true;
				if (refs.has(parent.uuid) || !nodes.has(parent.name) && refs.has(parent.name)) selected = true;
				parent = parent.parent ? nodes.get(parent.parent) : void 0;
			}
			if (!selected) continue;
			if (hidden && !options.include_hidden) {
				skipped.hidden++;
				continue;
			}
			for (const face of FACE_NAMES) {
				const f = cube.faces?.[face];
				if (!f || f.texture === null || f.enabled === false) {
					skipped.disabled++;
					continue;
				}
				const size = faceSize(cube, face);
				if (Math.min(...size) <= eps$1) {
					skipped.degenerate++;
					continue;
				}
				const sheet = f.texture && textures.get(f.texture);
				const row = {
					cube: cube.name,
					uuid: cube.uuid,
					face,
					texture: f.texture,
					frame: null,
					size,
					pixel_span: null,
					density: null,
					relative_error: null,
					max_grid_offset: null,
					sample: "unknown",
					flags: []
				};
				rows.push(row);
				if (!sheet || !(sheet.uvWidth > 0 && sheet.uvHeight > 0 && sheet.width > 0 && sheet.height > 0 && sheet.frames > 0)) {
					row.flags.push("missing_texture");
					continue;
				}
				if (!f.uv || f.uv.length !== 4 || !f.uv.every(Number.isFinite)) {
					row.flags.push("invalid_uv");
					continue;
				}
				const turn = f.rotation ?? 0;
				if (![
					0,
					90,
					180,
					270
				].includes(turn)) {
					row.flags.push("invalid_rotation");
					continue;
				}
				const uv = atlasUv(f.uv, sheet);
				row.frame = sheet.frame;
				const w = Math.abs(uv[2] - uv[0]), h = Math.abs(uv[3] - uv[1]);
				const spans = turn % 180 === 0 ? [w, h] : [h, w];
				row.pixel_span = pair(spans[0], spans[1]);
				row.density = pair(spans[0] / size[0], spans[1] / size[1]);
				row.max_grid_offset = round(Math.max(...uv.map(fraction)));
				if (f.uv.some((x, i) => x < -1e-6 || x > (i % 2 ? sheet.uvHeight : sheet.uvWidth) + eps$1)) row.flags.push("out_of_bounds");
				if (Math.min(w, h) < eps$1) row.flags.push("collapsed_uv");
				if (sheet.frame < 0 || sheet.frame >= sheet.frames) row.flags.push("frame_out_of_range");
				if (row.flags.length) continue;
				if (options.sample !== false) {
					const key = sheet.id + ":" + uv.join(",");
					if (!sampled.has(key)) sampled.set(key, classify(sheet, uv, budget));
					row.sample = sampled.get(key);
				}
				if (row.sample !== "patterned" && options.sample !== false) continue;
				for (const d of row.density) areas.set(d, (areas.get(d) ?? 0) + size[0] * size[1] / 2);
				if (options.seams !== false) planes.push(plane(cube, row, uv, turn, nodes));
			}
		}
		const distribution = [...areas].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
		const dominant = dominantDensity(distribution, tolerance);
		const baseline = options.expected ?? dominant;
		for (const row of rows) {
			if (!row.density || row.sample !== "patterned" && options.sample !== false || row.flags.length) continue;
			const [a, b] = row.density;
			if (baseline) {
				row.relative_error = pair(a / baseline - 1, b / baseline - 1);
				if (row.relative_error.some((v) => Math.abs(v) > tolerance + eps$1)) row.flags.push("density_deviation");
			}
			if (Math.abs(a - b) > Math.max(a, b) * tolerance + eps$1) row.flags.push("anisotropic");
		}
		const scan = scanSeams(planes, tolerance);
		const counts = {
			patterned: 0,
			solid: 0,
			transparent: 0,
			unknown: 0
		};
		for (const r of rows) counts[r.sample]++;
		const issues = rows.filter((r) => r.flags.length);
		const chosen = options.detail === "issues" ? issues : options.detail === "summary" ? [] : rows;
		const start = options.offset ?? 0, end = start + (options.limit ?? 120);
		return {
			unit: "texels_per_model_unit",
			dominant_density: dominant,
			expected_density: baseline,
			basis: options.sample === false ? "geometry" : "patterned_area",
			tolerance,
			distribution: distribution.slice(0, 32).map(([density, area]) => ({
				density,
				area: round(area)
			})),
			summary: {
				faces: rows.length,
				issues: issues.length,
				fractional_boundaries: rows.filter((r) => (r.max_grid_offset ?? 0) > eps$1).length,
				counts,
				skipped,
				sample_budget_exhausted: budget.remaining <= 0
			},
			...scan,
			faces: chosen.slice(start, end),
			next_offset: end < chosen.length ? end : null
		};
	}
	//#endregion
	//#region ../shared/dist/pure/inspect.js
	const RULES = {
		INVALID_GEOMETRY: "error",
		MISSING_PARENT: "error",
		PARENT_CYCLE: "error",
		INVALID_UV: "error",
		MISSING_TEXTURE: "error",
		INVALID_UV_ROTATION: "error",
		UV_OUT_OF_BOUNDS: "warn",
		COPLANAR: "warn",
		DEGENERATE: "warn",
		UNASSIGNED_FACE: "info",
		UV_SHARED: "info",
		UV_PARTIAL: "info",
		COLLAPSED_UV: "info",
		PLANE: "info",
		INVERTED: "info",
		THIN: "info",
		NESTED: "info",
		OUTLINE_CANDIDATE: "info",
		INTERSECTION: "info",
		EMPTY_GROUP: "info"
	};
	const eps = 1e-5;
	const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const cross = (a, b) => [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0]
	];
	const vec = (f) => [
		f(0),
		f(1),
		f(2)
	];
	const directions = [
		["west", "east"],
		["down", "up"],
		["north", "south"]
	];
	function radius(b, axis) {
		return b.axes.reduce((r, u, i) => r + Math.abs(dot(u, axis)) * b.half[i], 0);
	}
	function relation(a, b) {
		const delta = vec((i) => b.center[i] - a.center[i]);
		const gap = (axis) => Math.abs(dot(delta, axis)) - radius(a, axis) - radius(b, axis);
		let contact = false;
		for (const axis of [
			...a.axes,
			...b.axes,
			...a.axes.flatMap((u) => b.axes.map((v) => cross(u, v)))
		]) {
			const length = Math.hypot(...axis);
			if (length < eps) continue;
			const value = gap(axis) / length;
			if (value > eps) return;
			if (value >= -1e-5) contact = true;
		}
		let coplanar;
		for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
			const alignment = dot(a.axes[i], b.axes[j]);
			if (Math.abs(alignment) < .99999) continue;
			if (a.axes.some((v, k) => k !== i && gap(v) >= -1e-5) || b.axes.some((v, k) => k !== j && gap(v) >= -1e-5)) continue;
			for (const s of [0, 1]) {
				const t = alignment > 0 ? s : 1 - s;
				const af = directions[i][s], bf = directions[j][t];
				if (!a.faces.has(af) || !b.faces.has(bf)) continue;
				const ca = (s - .5) * a.dim[i], cb = dot(delta, a.axes[i]) + (t - .5) * b.dim[j] * alignment;
				if (Math.abs(ca - cb) < eps) coplanar = [af, bf];
			}
		}
		if (coplanar) return {
			code: "COPLANAR",
			faces: coplanar
		};
		if (contact) return;
		const contains = (outer, inner) => outer.axes.every((axis, i) => Math.abs(dot(delta, axis)) + radius(inner, axis) <= outer.half[i] + eps);
		const outer = contains(a, b) ? a : contains(b, a) ? b : null;
		if (!outer) return { code: "INTERSECTION" };
		const inner = outer === a ? b : a;
		const margin = vec((i) => outer.half[i] - inner.half[i]);
		if (Math.hypot(...delta) < eps && outer.dim.every((d, i) => d < 0 && inner.dim[i] > 0 && margin[i] > eps && Math.abs(dot(outer.axes[i], inner.axes[i])) > .99999)) return {
			code: "OUTLINE_CANDIDATE",
			outer: outer.cube.uuid,
			margin
		};
		return {
			code: "NESTED",
			outer: outer.cube.uuid
		};
	}
	function inspectModel(nodes, sheets, options) {
		const profile = options.profile;
		const rules = { ...RULES };
		if (profile === "solid") Object.assign(rules, {
			PLANE: "error",
			INVERTED: "warn",
			INTERSECTION: "warn",
			DEGENERATE: "error",
			UNASSIGNED_FACE: "warn"
		});
		if (profile === "generic") Object.assign(rules, {
			PLANE: "warn",
			INVERTED: "warn",
			UNASSIGNED_FACE: "warn"
		});
		Object.assign(rules, options.rules);
		const byId = new Map(nodes.map((n) => [n.uuid, n]));
		const textures = new Map(sheets.map((t) => [t.id, t]));
		const findings = [];
		const summary = {
			errors: 0,
			warns: 0,
			infos: 0
		};
		const counts = {};
		function add(code, node, extra = {}) {
			const severity = rules[code];
			if (severity === "off") return;
			counts[code] = (counts[code] ?? 0) + 1;
			summary[severity === "error" ? "errors" : severity === "warn" ? "warns" : "infos"]++;
			if (findings.length < 2e4) findings.push({
				code,
				severity,
				uuid: node.uuid,
				name: node.name,
				...extra
			});
		}
		const boxes = [];
		const islands = new Map();
		const parents = new Set(nodes.map((n) => n.parent));
		for (const cube of nodes) {
			const tree = [cube];
			const seen = new Set([cube.uuid]);
			let p = cube.parent;
			while (p) {
				const g = byId.get(p);
				if (!g || g.type !== "group") {
					add("MISSING_PARENT", cube, { parent: p });
					break;
				}
				if (seen.has(p)) {
					add("PARENT_CYCLE", cube);
					break;
				}
				seen.add(p);
				tree.push(g);
				p = g.parent;
			}
			if (cube.type === "group") {
				if (!parents.has(cube.uuid)) add("EMPTY_GROUP", cube);
				continue;
			}
			if (!cube.from || !cube.to || [
				cube.from,
				cube.to,
				cube.origin,
				cube.rotation
			].some((v) => v.length !== 3 || !v.every(Number.isFinite))) {
				add("INVALID_GEOMETRY", cube);
				continue;
			}
			const dim = signedExtent(cube);
			const half = vec((i) => Math.abs(dim[i]) / 2);
			if (!dim.every(Number.isFinite)) {
				add("INVALID_GEOMETRY", cube);
				continue;
			}
			const zero = half.filter((x) => x < eps).length;
			if (dim.some((x) => x < 0)) add("INVERTED", cube, { dimensions: dim });
			if (dim.some((x) => Math.abs(x) > eps && Math.abs(x) < .5)) add("THIN", cube, { dimensions: dim });
			const faces = new Set();
			for (const face of FACE_NAMES) {
				const f = cube.faces?.[face];
				if (!f || f.texture === null || f.enabled === false || Math.min(...faceSize(cube, face)) < eps) continue;
				faces.add(face);
				const sheet = f.texture && textures.get(f.texture);
				if (f.texture === false) add("UNASSIGNED_FACE", cube, { face });
				else if (!sheet) add("MISSING_TEXTURE", cube, {
					face,
					texture: f.texture
				});
				if (!f.uv || f.uv.length !== 4 || !f.uv.every(Number.isFinite)) {
					add("INVALID_UV", cube, { face });
					continue;
				}
				if (![
					0,
					90,
					180,
					270
				].includes(f.rotation ?? 0)) add("INVALID_UV_ROTATION", cube, { face });
				if (!sheet) continue;
				const [a, b, c, d] = f.uv;
				const rect = [
					Math.min(a, c),
					Math.min(b, d),
					Math.max(a, c),
					Math.max(b, d)
				];
				if (rect[0] < -1e-5 || rect[1] < -1e-5 || rect[2] > sheet.uvWidth + eps || rect[3] > sheet.uvHeight + eps) add("UV_OUT_OF_BOUNDS", cube, {
					face,
					uv: f.uv,
					canvas: [sheet.uvWidth, sheet.uvHeight]
				});
				if (a === c || b === d) {
					add("COLLAPSED_UV", cube, { face });
					continue;
				}
				if (!islands.has(sheet.id)) islands.set(sheet.id, new Map());
				const set = islands.get(sheet.id);
				const key = rect.join(",");
				const existing = set.get(key);
				if (existing) existing.shared++;
				else set.set(key, {
					cube,
					face,
					rect,
					shared: 1
				});
			}
			if (zero === 1 && faces.size) add("PLANE", cube, { faces: [...faces] });
			else if (zero) add("DEGENERATE", cube, { dimensions: dim });
			if (!faces.size || tree.some((n) => n.visibility === false)) continue;
			let center = localCenter(cube);
			let axes = [
				[
					1,
					0,
					0
				],
				[
					0,
					1,
					0
				],
				[
					0,
					0,
					1
				]
			];
			for (const node of tree) {
				center = rotatePoint(center, node.origin, node.rotation);
				axes = axes.map((axis) => rotatePoint(axis, [
					0,
					0,
					0
				], node.rotation));
			}
			const box = {
				cube,
				center,
				axes,
				half,
				faces,
				dim,
				minX: 0,
				maxX: 0
			};
			const r = radius(box, [
				1,
				0,
				0
			]);
			box.minX = center[0] - r;
			box.maxX = center[0] + r;
			boxes.push(box);
		}
		let comparisons = 0;
		boxes.sort((a, b) => a.minX - b.minX);
		outer: for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length && boxes[j].minX <= boxes[i].maxX + eps; j++) {
			if (++comparisons > 2e5) break outer;
			const match = relation(boxes[i], boxes[j]);
			if (match) {
				const { code, ...detail } = match;
				add(code, boxes[i].cube, {
					other: boxes[j].cube.uuid,
					...detail
				});
			}
		}
		let uvPairs = 0;
		for (const [texture, set] of islands) {
			const unique = [...set.values()].sort((a, b) => a.rect[0] - b.rect[0]);
			for (const u of unique) if (u.shared > 1) add("UV_SHARED", u.cube, {
				face: u.face,
				texture,
				count: u.shared,
				rect: u.rect
			});
			loop: for (let i = 0; i < unique.length; i++) for (let j = i + 1; j < unique.length && unique[j].rect[0] < unique[i].rect[2] - eps; j++) {
				if (++uvPairs > 5e5) break loop;
				const a = unique[i], b = unique[j];
				if (a.rect[3] > b.rect[1] + eps && b.rect[3] > a.rect[1] + eps) add("UV_PARTIAL", a.cube, {
					face: a.face,
					other: b.cube.uuid,
					other_face: b.face,
					texture
				});
			}
		}
		const start = options.offset ?? 0, end = start + (options.limit ?? 100);
		const order = {
			error: 0,
			warn: 1,
			info: 2,
			off: 3
		};
		findings.sort((a, b) => order[a.severity] - order[b.severity]);
		return {
			profile,
			summary,
			counts,
			findings: findings.slice(start, end),
			next_offset: end < findings.length ? end : null,
			truncated: comparisons > 2e5 || uvPairs > 5e5 || findings.length < summary.errors + summary.warns + summary.infos
		};
	}
	//#endregion
	//#region ../shared/dist/index.js
	const PROTOCOL_NAME = "luzzi-blockbench-mcp";
	//#endregion
	//#region src/version.ts
	const PLUGIN_VERSION = "2.0.0";
	//#endregion
	//#region src/config.ts
	const TOKEN_STORAGE_KEY = "bbmcp_secret";
	function readStorage(key) {
		try {
			return localStorage?.getItem(key) ?? "";
		} catch {
			return "";
		}
	}
	function writeStorage(key, value) {
		try {
			localStorage?.setItem(key, value);
		} catch {}
	}
	function randomSecret() {
		const bytes = new Uint8Array(24);
		const cryptoApi = globalThis.crypto;
		if (cryptoApi?.getRandomValues) cryptoApi.getRandomValues(bytes);
		else throw new Error("System randomness is unavailable. MCP startup cancelled.");
		return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
	}
	function ensureSecret() {
		const stored = readStorage(TOKEN_STORAGE_KEY);
		const fromSetting = typeof settings?.bbmcp_secret?.value === "string" ? settings.bbmcp_secret.value : "";
		const secret = fromSetting.length >= 16 && fromSetting !== stored ? fromSetting : stored.length >= 16 ? stored : randomSecret();
		if (secret !== stored) writeStorage(TOKEN_STORAGE_KEY, secret);
		if (settings?.bbmcp_secret && fromSetting !== secret) settings.bbmcp_secret.value = secret;
		return secret;
	}
	function readConfig() {
		const portRaw = settings?.bbmcp_port?.value;
		const port = typeof portRaw === "number" ? portRaw : Number(portRaw ?? DEFAULTS.mcpPort);
		return {
			port: Number.isFinite(port) ? port : DEFAULTS.mcpPort,
			secret: ensureSecret(),
			autostart: settings?.bbmcp_autostart?.value !== false
		};
	}
	function registerSettings() {
		if (typeof Setting !== "function") return;
		new Setting("bbmcp_port", {
			value: DEFAULTS.mcpPort,
			category: "general",
			name: "MCP Server Port",
			description: "Loopback HTTP port for the in-process MCP server (127.0.0.1).",
			type: "number"
		});
		new Setting("bbmcp_secret", {
			value: "",
			category: "general",
			name: "MCP Access Token",
			description: "Bearer token every MCP client must send. Generated randomly on first load — copy it into your client config.",
			type: "text"
		});
		new Setting("bbmcp_autostart", {
			value: true,
			category: "general",
			name: "Start MCP Server on launch",
			description: "Listen for MCP clients as soon as the plugin loads.",
			type: "toggle"
		});
	}
	//#endregion
	//#region src/errors.ts
	var CommandError = class extends Error {
		code;
		details;
		constructor(code, message, details) {
			super(message);
			this.code = code;
			this.details = details;
		}
		toPayload() {
			return makeError(this.code, this.message, this.details);
		}
	};
	function toErrorPayload(err) {
		if (err instanceof CommandError) return err.toPayload();
		if (err instanceof Error) {
			const code = err.code;
			return makeError(code ?? "E_BLOCKBENCH_ERROR", err.message);
		}
		return makeError("E_BLOCKBENCH_ERROR", String(err));
	}
	//#endregion
	//#region src/host.ts
	function requireNodeModule(name) {
		const loader = typeof require === "function" ? require : globalThis.require;
		if (!loader) throw new CommandError("E_BLOCKBENCH_ERROR", "Node modules unavailable — use the Blockbench DESKTOP app.");
		try {
			const value = loader(name);
			if (!value) throw new Error("denied");
			return value;
		} catch {
			throw new CommandError("E_BLOCKBENCH_ERROR", `Node module "${name}" unavailable; allow this plugin's desktop module permission and retry.`);
		}
	}
	function toast(message, ms = 3e3) {
		try {
			Blockbench?.showQuickMessage?.(message, ms);
		} catch {}
	}
	function withUndo(aspects, label, fn) {
		if (Undo.current_save) throw new CommandError("E_BLOCKBENCH_ERROR", "Cannot interrupt an existing editor edit.");
		const state = { ...aspects };
		const add = (key, items) => {
			for (const item of items) if (!state[key].includes(item)) state[key].push(item);
		};
		state.elements = [...aspects.elements ?? []];
		state.textures = [...aspects.textures ?? []];
		if (aspects.outliner || aspects.groups) state.groups = [...aspects.groups ?? []];
		const track = {
			addElements(items) {
				for (const e of items) add(e instanceof Group ? "groups" : "elements", [e]);
			},
			addTextures(items) {
				add("textures", items);
			}
		};
		Undo.initEdit(state);
		function sync() {
			if (state.outliner) {
				const cubes = new Set(Cube.all), groups = new Set(Group.all);
				state.elements = state.elements.filter((c) => !(c instanceof Cube) || cubes.has(c));
				state.groups = state.groups.filter((g) => groups.has(g));
			}
		}
		try {
			const result = fn(track);
			sync();
			Undo.finishEdit(label, state);
			return result;
		} catch (error) {
			sync();
			Undo.cancelEdit(true);
			throw error;
		}
	}
	function canvasOf(tex) {
		const canvas = tex?.canvas ?? tex?.getCanvas?.();
		if (!canvas) throw new CommandError("E_BLOCKBENCH_ERROR", "Texture has no canvas");
		return canvas;
	}
	function wrapTexture(tex) {
		return {
			uuid: tex.uuid,
			name: tex.name,
			width: tex.width ?? tex.canvas?.width ?? 16,
			height: tex.height ?? tex.canvas?.height ?? 16,
			raw: tex,
			edit(fn, label) {
				if (typeof tex.edit === "function") {
					tex.edit((canvas) => {
						const ctx = canvas.getContext("2d");
						if (ctx) fn(ctx, canvas);
					}, {
						edit_name: label,
						no_undo: true
					});
					return;
				}
				const canvas = canvasOf(tex);
				const ctx = canvas.getContext("2d");
				if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
				fn(ctx, canvas);
				tex.updateChangesAfterEdit?.();
			},
			read(fn) {
				const canvas = canvasOf(tex);
				const ctx = canvas.getContext("2d");
				if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
				return fn(ctx, canvas);
			},
			toDataURL(maxEdge = 256) {
				const canvas = canvasOf(tex);
				const w = canvas.width || tex.width || 16;
				const h = canvas.height || tex.height || 16;
				const scale = Math.min(1, maxEdge / Math.max(w, h, 1));
				if (scale >= .999) return canvas.toDataURL("image/png");
				const out = document.createElement("canvas");
				out.width = Math.max(1, Math.round(w * scale));
				out.height = Math.max(1, Math.round(h * scale));
				const ctx = out.getContext("2d");
				if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
				ctx.imageSmoothingEnabled = false;
				ctx.drawImage(canvas, 0, 0, out.width, out.height);
				return out.toDataURL("image/png");
			}
		};
	}
	function findTexture(ref) {
		const all = Texture?.all ?? [];
		let hit = ref ? all.find((t) => t.uuid === ref) : void 0;
		if (ref && !hit) {
			const matches = all.filter((t) => t.name === ref);
			if (matches.length > 1) throw new CommandError("E_INVALID_PARAM", "Ambiguous texture name. Use its UUID: " + ref);
			hit = matches[0];
		}
		if (!ref && all.length > 1) throw new CommandError("E_INVALID_PARAM", "Multiple textures. Specify a texture name, UUID or a face.");
		if (!ref) hit = all[0];
		return hit ? wrapTexture(hit) : void 0;
	}
	function listTextures() {
		return (Texture?.all ?? []).map((t) => wrapTexture(t));
	}
	function createTexture(opts) {
		const existing = findTexture(opts.name);
		if (existing) return existing;
		const canvas = document.createElement("canvas");
		canvas.width = Math.max(1, Math.round(opts.width));
		canvas.height = Math.max(1, Math.round(opts.height));
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
		if (opts.fill) {
			ctx.fillStyle = opts.fill;
			ctx.fillRect(0, 0, canvas.width, canvas.height);
		}
		const tex = new Texture({ name: opts.name });
		tex.width = canvas.width;
		tex.height = canvas.height;
		tex.internal = true;
		const target = tex.canvas;
		target.width = canvas.width;
		target.height = canvas.height;
		target.getContext("2d").drawImage(canvas, 0, 0);
		tex.add(false);
		tex.updateChangesAfterEdit();
		return wrapTexture(tex);
	}
	function refreshCanvas(elements) {
		try {
			if (elements?.length && typeof Canvas?.updateView === "function") {
				const uuids = new Set(elements.map((e) => e.uuid));
				const groups = (Group?.all ?? []).filter((g) => uuids.has(g.uuid));
				const expand = (group) => {
					for (const child of group.children ?? []) {
						uuids.add(child.uuid);
						if (child.children) expand(child);
					}
				};
				for (const group of groups) expand(group);
				const cubes = (Cube?.all ?? []).filter((c) => uuids.has(c.uuid));
				Canvas.updateView({
					elements: cubes,
					groups,
					element_aspects: {
						geometry: true,
						uv: true,
						faces: true,
						transform: true,
						visibility: true
					},
					group_aspects: {
						transform: true,
						visibility: true
					},
					selection: false
				});
				Canvas.updateAll?.();
				return;
			}
			Canvas?.updateAll?.();
		} catch {
			try {
				Canvas?.updateAll?.();
			} catch {}
		}
	}
	function currentFormatId() {
		return Format?.id ?? null;
	}
	function listFormats() {
		const formats = Formats ?? {};
		return Object.entries(formats).map(([key, value]) => ({
			id: value?.id ?? key,
			name: value?.name ?? value?.display_name ?? value?.id ?? key,
			box_uv: typeof value?.box_uv === "boolean" ? value.box_uv : null
		})).sort((a, b) => a.id.localeCompare(b.id));
	}
	function createProject(opts) {
		let formatId = opts.format;
		let formatApi = Object.hasOwn(Formats, formatId) ? Formats[formatId] : void 0;
		if (!formatApi && opts.format === "geckolib_model") {
			const hit = Object.keys(Formats ?? {}).find((k) => k.toLowerCase().includes("gecko"));
			if (!hit) throw new CommandError("E_UNSUPPORTED_FORMAT", "GeckoLib is not installed.");
			formatId = hit;
			formatApi = Formats[hit];
		}
		if (!formatApi) throw new CommandError("E_UNSUPPORTED_FORMAT", `Unknown format "${opts.format}".`);
		if (typeof newProject !== "function") throw new CommandError("E_BLOCKBENCH_ERROR", "newProject() unavailable in this Blockbench build.");
		const wantsBox = opts.uv_mode === "box" || opts.uv_mode !== "face" && formatApi.box_uv === true;
		if (opts.uv_mode && opts.uv_mode !== "auto") {
			if (!(formatApi.optional_box_uv !== false) && typeof formatApi.box_uv === "boolean" && opts.uv_mode === "box" !== formatApi.box_uv) throw new CommandError("E_INVALID_PARAM", `Format "${formatId}" does not support uv_mode "${opts.uv_mode}".`);
		}
		if (opts.uv_mode === "box" && formatId === "java_block") throw new CommandError("E_INVALID_PARAM", "java_block requires uv_mode 'face'.");
		const before = Project;
		if (newProject(formatApi) === false) throw new CommandError("E_BLOCKBENCH_ERROR", "Project creation was cancelled.");
		const created = Project;
		if (!created || created === before) throw new CommandError("E_BLOCKBENCH_ERROR", "A new project was not created.");
		if (opts.name) created.name = opts.name;
		if (opts.geometry_name) created.geometry_name = opts.geometry_name;
		created.box_uv = wantsBox;
		if (opts.texture_width) created.texture_width = Math.round(opts.texture_width);
		if (opts.texture_height) created.texture_height = Math.round(opts.texture_height);
		return {
			format: Format?.id ?? formatId,
			name: created.name,
			uv_mode: created.box_uv ? "box" : "face"
		};
	}
	function captureView(view, size, style) {
		const native = view === "viewport" || view === "display";
		const preview = native ? typeof Preview !== "undefined" && Preview.selected : Screencam.NoAAPreview;
		if (!preview || typeof Screencam?.screenshotPreview !== "function") throw new CommandError("E_BLOCKBENCH_ERROR", "Requested Blockbench preview unavailable: " + view);
		if (view === "display" && (typeof Modes === "undefined" || !Modes.display)) throw new CommandError("E_INVALID_PARAM", "Display mode requires an active display slot.");
		const mode = typeof BarItems !== "undefined" ? BarItems.view_mode : null;
		const shading = settings.shading;
		const old = {
			project: Project.view_mode,
			button: mode?.value,
			shading: shading?.value
		};
		const override = [
			"unlit",
			"wireframe",
			"solid"
		].includes(style ?? "");
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new CommandError("E_TIMEOUT", "Screenshot timed out.")), 15e3);
			try {
				if (override) {
					if (!mode || !shading || !Canvas.updateViewMode) throw new CommandError("E_UNSUPPORTED_FORMAT", "View style controls unavailable.");
					mode.value = style === "unlit" ? "textured" : style;
					Project.view_mode = mode.value;
					if (style === "unlit") shading.value = false;
					Canvas.updateViewMode();
				}
				if (!native) {
					const frame = framing(view);
					preview.loadAnglePreset(frame.preset);
					preview.resize(size, size);
					const cam = preview.camOrtho;
					cam.zoom = Math.min(cam.right - cam.left, cam.top - cam.bottom) / frame.span;
					cam.near = .01;
					cam.far = Math.max(1e3, frame.span * 10 + 128);
					cam.updateProjectionMatrix();
					preview.controls?.update?.();
				}
				const gui = view === "display" && globalThis.DisplayMode?.display_slot === "gui";
				Screencam.screenshotPreview(preview, gui ? 0 : { crop: false }, (url) => {
					if (!url?.startsWith("data:image/")) {
						clearTimeout(timer);
						reject(new CommandError("E_BLOCKBENCH_ERROR", "Empty native screenshot."));
						return;
					}
					const image = new Image();
					image.onload = () => {
						clearTimeout(timer);
						resolve({
							dataUrl: url,
							width: image.naturalWidth,
							height: image.naturalHeight
						});
					};
					image.onerror = () => {
						clearTimeout(timer);
						reject(new CommandError("E_BLOCKBENCH_ERROR", "Invalid screenshot PNG."));
					};
					image.src = url;
				});
			} catch (e) {
				clearTimeout(timer);
				reject(e);
			} finally {
				if (override && mode && shading && Canvas.updateViewMode) {
					Project.view_mode = old.project;
					mode.value = old.button;
					shading.value = old.shading;
					Canvas.updateViewMode();
				}
			}
		});
	}
	function framing(view) {
		const cubes = (Cube?.all ?? []).filter((cube) => {
			if (cube.visibility === false) return false;
			let parent = cube.parent;
			let guard = 0;
			while (parent && parent !== "root" && typeof parent !== "string" && guard < 32) {
				if (parent.visibility === false) return false;
				parent = parent.parent;
				guard += 1;
			}
			return true;
		});
		const points = [];
		for (const cube of cubes) {
			const mesh = cube.mesh;
			if (mesh?.geometry?.boundingBox && mesh?.matrixWorld) {
				mesh.updateWorldMatrix(true, false);
				const b = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
				points.push(b.min.toArray(), b.max.toArray());
				continue;
			}
			points.push(...boxCorners(cube));
		}
		const min = points.length ? [...points[0]] : [
			-8,
			-8,
			-8
		];
		const max = points.length ? [...points[0]] : [
			8,
			8,
			8
		];
		for (const point of points) for (let i = 0; i < 3; i++) {
			min[i] = Math.min(min[i], point[i]);
			max[i] = Math.max(max[i], point[i]);
		}
		const center = min.map((v, i) => (v + max[i]) / 2);
		const radius = Math.max(.01, Math.hypot(...max.map((v, i) => v - center[i])));
		const directions = {
			north: [
				0,
				0,
				-1
			],
			south: [
				0,
				0,
				1
			],
			east: [
				1,
				0,
				0
			],
			west: [
				-1,
				0,
				0
			],
			up: [
				0,
				1,
				1e-4
			],
			down: [
				0,
				-1,
				1e-4
			],
			iso: [
				1,
				.8,
				1
			]
		};
		const dir = directions[view] ?? directions.iso;
		const distance = radius * 4 + 64;
		const length = Math.hypot(dir[0], dir[1], dir[2]);
		return {
			preset: {
				projection: "orthographic",
				position: center.map((v, i) => v + dir[i] / length * distance),
				target: center
			},
			span: radius * 2.3
		};
	}
	function showBlockingDialog(opts) {
		return { result: new Promise((resolve) => {
			const message = opts.message.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
			Blockbench.showMessageBox({
				title: opts.title,
				message,
				buttons: opts.buttons,
				confirm: 0,
				cancel: opts.buttons.length - 1
			}, (button) => resolve({ index: Number(button) }));
		}) };
	}
	//#endregion
	//#region src/bb.ts
	function requireProject() {
		if (!Project) throw new CommandError("E_NOT_FOUND", "No project is open. Call create_project first.");
	}
	function findCube(ref) {
		const byId = Cube.all.find((c) => c.uuid === ref);
		if (byId) return byId;
		const matches = Cube.all.filter((c) => c.name === ref);
		if (matches.length > 1) throw new CommandError("E_INVALID_PARAM", "Ambiguous cube name. Use its UUID: " + ref);
		return matches[0];
	}
	function requireCube(ref) {
		const cube = findCube(ref);
		if (!cube) throw new CommandError("E_NOT_FOUND", `Cube not found: ${ref}`);
		return cube;
	}
	function parentUuid(parent) {
		if (!parent || parent === "root") return null;
		return typeof parent === "string" ? parent : parent.uuid ?? null;
	}
	function resolveRefs(nodes, refs) {
		if (!refs) return void 0;
		const byId = new Map(nodes.map((n) => [n.uuid, n]));
		const byName = new Map();
		for (const n of nodes) byName.set(n.name, byName.has(n.name) ? null : n);
		return [...new Set(refs.map((key) => {
			const hit = byId.get(key) ?? byName.get(key);
			if (hit === null) throw new CommandError("E_INVALID_PARAM", "Ambiguous name. Supply a UUID: " + key);
			if (!hit) throw new CommandError("E_NOT_FOUND", "Unknown element: " + key);
			return hit.uuid;
		}))];
	}
	function snapshotElements() {
		const out = [];
		for (const group of Group?.all ?? []) out.push({
			uuid: group.uuid,
			name: group.name,
			type: "group",
			parent: parentUuid(group.parent),
			origin: [...group.origin ?? [
				0,
				0,
				0
			]],
			rotation: [...group.rotation ?? [
				0,
				0,
				0
			]],
			visibility: group.visibility !== false
		});
		for (const cube of Cube?.all ?? []) out.push({
			uuid: cube.uuid,
			name: cube.name,
			type: "cube",
			parent: parentUuid(cube.parent),
			origin: [...cube.origin ?? cube.from ?? [
				0,
				0,
				0
			]],
			rotation: [...cube.rotation ?? [
				0,
				0,
				0
			]],
			from: [...cube.from ?? [
				0,
				0,
				0
			]],
			to: [...cube.to ?? [
				0,
				0,
				0
			]],
			inflate: cube.inflate ?? 0,
			visibility: cube.visibility !== false,
			stretch: cube.stretch ? [...cube.stretch] : void 0,
			meshScale: cube.rescale && Format.rotate_cubes ? cube.mesh?.scale?.toArray() : void 0
		});
		return out;
	}
	function resolveUvMode(explicit) {
		return resolveUvModeFromHints({
			explicit,
			projectBoxUv: typeof Project?.box_uv === "boolean" ? Project.box_uv : null,
			formatBoxUv: typeof Format?.box_uv === "boolean" ? Format.box_uv : null,
			formatId: currentFormatId(),
			cubeBoxFlags: (Cube?.all ?? []).map((c) => Boolean(c.box_uv))
		});
	}
	function getElements(opts, tab = Project) {
		const wanted = opts.refs?.length ? new Set(opts.refs) : null;
		const match = (el) => !wanted || wanted.has(el.uuid) || wanted.has(el.name);
		const { groups, cubes } = tabData(tab);
		const rows = [...groups.filter(match), ...cubes.filter(match)];
		const start = opts.offset ?? 0, end = start + (opts.limit ?? rows.length);
		const page = new Set(rows.slice(start, end));
		return {
			project_id: tab.uuid,
			total: rows.length,
			next_offset: end < rows.length ? end : null,
			groups: groups.filter((g) => page.has(g)).map((group) => ({
				uuid: group.uuid,
				name: group.name,
				parent: parentUuid(group.parent),
				origin: [...group.origin ?? []],
				rotation: [...group.rotation ?? []],
				visibility: group.visibility !== false,
				export: group.export !== false,
				color: group.color,
				children: (group.children ?? []).map((c) => c.uuid)
			})),
			cubes: cubes.filter((c) => page.has(c)).map((cube) => ({
				uuid: cube.uuid,
				name: cube.name,
				parent: parentUuid(cube.parent),
				from: [...cube.from ?? []],
				to: [...cube.to ?? []],
				origin: [...cube.origin ?? []],
				rotation: [...cube.rotation ?? []],
				inflate: cube.inflate ?? 0,
				visibility: cube.visibility !== false,
				box_uv: cube.box_uv ?? false,
				uv_offset: cube.uv_offset ? [...cube.uv_offset] : null,
				stretch: cube.stretch ? [...cube.stretch] : void 0,
				autouv: cube.autouv,
				shade: cube.shade,
				rescale: cube.rescale,
				export: cube.export !== false,
				color: cube.color,
				mirror_uv: cube.mirror_uv ?? false,
				faces: Object.fromEntries(Object.entries(cube.faces ?? {}).map(([name, face]) => [name, {
					uv: face?.uv ? [...face.uv] : null,
					rotation: face?.rotation ?? 0,
					material_name: face?.material_name,
					cullface: face?.cullface,
					tint: face?.tint,
					enabled: face?.enabled,
					texture: face?.texture?.uuid ?? face?.texture ?? null
				}]))
			}))
		};
	}
	function tabData(tab) {
		if (!tab) throw new CommandError("E_NOT_FOUND", "No project is open.");
		return {
			groups: tab === Project ? Group.all : tab.groups,
			cubes: tab === Project ? Cube.all : tab.elements.filter((el) => el instanceof Cube || el.type === "cube")
		};
	}
	function projectSummary(tab = Project, includeTree = true) {
		const { groups, cubes } = tabData(tab);
		const outliner = [...groups.map((g) => ({
			uuid: g.uuid,
			name: g.name,
			type: "group",
			parent: parentUuid(g.parent)
		})), ...cubes.map((c) => ({
			uuid: c.uuid,
			name: c.name,
			type: "cube",
			parent: parentUuid(c.parent)
		}))];
		return {
			project_id: tab.uuid,
			active: tab === Project,
			format: tab.format?.id ?? currentFormatId() ?? "unknown",
			name: tab?.name ?? null,
			geometry_name: tab?.geometry_name ?? null,
			texture_width: tab?.texture_width ?? null,
			texture_height: tab?.texture_height ?? null,
			uv_mode: tab === Project ? resolveUvMode() : tab.box_uv ? "box" : "face",
			cubes: cubes.length,
			groups: groups.length,
			textures: (tab.textures ?? Texture.all).length,
			animations: (tab.animations ?? Animation.all).length,
			outliner: includeTree ? outliner : void 0
		};
	}
	//#endregion
	//#region src/tools/status.ts
	function projects() {
		return typeof ModelProject !== "undefined" && ModelProject.all ? ModelProject.all : Project ? [Project] : [];
	}
	function lookup(id) {
		const project = id ? projects().find((tab) => tab.uuid === id) : Project;
		if (!project) throw new CommandError("E_NOT_FOUND", id ? "Unknown project UUID: " + id : "No active project.");
		return project;
	}
	function history(action) {
		requireProject();
		const undo = Undo;
		if (undo.current_save) throw new CommandError("E_BLOCKBENCH_ERROR", "An edit is in progress.");
		const index = undo.index;
		undo[action](false);
		return {
			action,
			changed: index == null ? null : index !== undo.index,
			project_id: Project.uuid
		};
	}
	const statusTools = {
		health: () => ({
			server: PROTOCOL_NAME,
			plugin_version: PLUGIN_VERSION,
			tool_count: TOOL_NAMES.length,
			protocol_version: 1,
			mcp_protocol_version: PROTOCOL_VERSION_MCP,
			blockbench_version: Blockbench.version,
			blockbench_supported: isBlockbenchSupported(Blockbench.version),
			min_blockbench_version: MIN_BLOCKBENCH_VERSION,
			project_id: Project?.uuid ?? null,
			project_open: Boolean(Project),
			format: currentFormatId(),
			uv_mode: Project ? resolveUvMode() : null,
			capabilities: [
				"geometry",
				"textures",
				"texel_density",
				"project_tabs",
				"model_json",
				"file_scope",
				...typeof Screencam !== "undefined" && typeof Screencam.screenshotPreview === "function" ? ["screenshots"] : []
			]
		}),
		list_formats: () => ({
			formats: listFormats().map((item) => ({
				...item,
				optional_box_uv: !!Formats[item.id]?.optional_box_uv,
				per_texture_uv_size: !!Formats[item.id]?.per_texture_uv_size
			})),
			codecs: Object.keys(Codecs).filter((id) => typeof Codecs[id]?.compile === "function")
		}),
		list_projects: () => ({
			active_id: Project?.uuid ?? null,
			projects: projects().map((tab) => ({
				project_id: tab.uuid,
				name: tab.name,
				format: tab.format?.id,
				active: tab === Project,
				saved: tab.saved
			}))
		}),
		switch_project: ({ project_id }) => {
			const tab = lookup(project_id);
			if (tab !== Project && (typeof tab.select !== "function" || tab.select() === false || Project !== tab)) throw new CommandError("E_BLOCKBENCH_ERROR", "Blockbench could not activate this project. Check for locked tabs.");
			return projectSummary(tab, false);
		},
		get_project_summary: ({ project_id, outliner }) => projectSummary(lookup(project_id), outliner !== false),
		get_elements: (args) => getElements(args, lookup(args.project_id)),
		list_textures: () => {
			requireProject();
			return { textures: listTextures().map(({ uuid, name, width, height, raw: t }) => ({
				uuid,
				name,
				width,
				height,
				uv_width: t.getUVWidth?.() ?? Project.texture_width,
				uv_height: t.getUVHeight?.() ?? Project.texture_height,
				frame_count: t.frameCount || 1,
				frame_height: t.display_height || height,
				current_frame: t.currentFrame ?? 0
			})) };
		},
		undo: () => history("undo"),
		redo: () => history("redo")
	};
	//#endregion
	//#region src/session.ts
	const session = {
		scopedDirectory: null,
		references: [],
		activity: [],
		referenceSeq: 0
	};
	function logActivity(entry) {
		session.activity.push(entry);
		if (session.activity.length > 200) session.activity.splice(0, session.activity.length - 200);
	}
	function fsApi() {
		const fs = requireNodeModule("fs");
		if (!fs?.existsSync || !fs.readFileSync || !fs.writeFileSync) throw new CommandError("E_BLOCKBENCH_ERROR", "Filesystem not available (use the desktop app).");
		return fs;
	}
	function pathApi() {
		const path = requireNodeModule("path");
		if (!path?.resolve || !path.relative) throw new CommandError("E_BLOCKBENCH_ERROR", "path module unavailable (use the desktop app).");
		return path;
	}
	function scopedPath(target) {
		if (!session.scopedDirectory) throw new CommandError("E_SCOPE_DENIED", "Request access via project_scope action=request.");
		const paths = pathApi();
		if (!paths.isAbsolute(target)) throw new CommandError("E_SCOPE_DENIED", "Destination path must be absolute.");
		const root = paths.resolve(session.scopedDirectory);
		const resolved = paths.resolve(target);
		const relative = paths.relative(root, resolved);
		if (relative === ".." || relative.startsWith("..\\") || relative.startsWith("../") || paths.isAbsolute(relative)) throw new CommandError("E_SCOPE_DENIED", `Path must stay inside the approved directory: ${root}`);
		const fs = fsApi();
		const canonical = fs.realpathSync(fs.existsSync(resolved) ? resolved : paths.dirname(resolved));
		const physical = paths.relative(fs.realpathSync(root), canonical);
		if (physical === ".." || /^\.\.[\\/]/.test(physical) || paths.isAbsolute(physical)) throw new CommandError("E_SCOPE_DENIED", "The resolved file is outside the approved folder.");
		return resolved;
	}
	function readScopedFile(target) {
		const resolved = scopedPath(target);
		const fs = fsApi();
		if (!fs.existsSync(resolved)) throw new CommandError("E_NOT_FOUND", `File not found: ${resolved}`);
		return fs.readFileSync(resolved);
	}
	function writeScopedFile(target, data, overwrite) {
		const resolved = scopedPath(target);
		const fs = fsApi();
		if (fs.existsSync(resolved) && overwrite !== true) throw new CommandError("E_SCOPE_DENIED", `File exists; pass overwrite:true — ${resolved}`);
		fs.writeFileSync(resolved, data);
		return {
			path: resolved,
			bytes: typeof data === "string" ? new TextEncoder().encode(data).byteLength : data.byteLength
		};
	}
	//#endregion
	//#region src/tools/project.ts
	function serialize(content) {
		if (typeof content === "string" || content instanceof Uint8Array) return content;
		if (typeof ArrayBuffer !== "undefined" && content instanceof ArrayBuffer) return new Uint8Array(content);
		if (content === void 0 || content === null) throw new CommandError("E_BLOCKBENCH_ERROR", "Codec returned no content.");
		if (typeof content === "object" && "then" in content) throw new CommandError("E_BLOCKBENCH_ERROR", "Codec returned a Promise; it must be awaited before serializing.");
		return JSON.stringify(content, null, 2);
	}
	const fileTools = {
		propose_scoped_directory: async (args) => {
			const paths = pathApi();
			if (!paths.isAbsolute(args?.path)) throw new CommandError("E_INVALID_PARAM", "Scoped directory must be an absolute path.");
			const resolved = paths.resolve(args.path);
			if (!fsApi().existsSync(resolved) || !fsApi().statSync(resolved).isDirectory()) throw new CommandError("E_NOT_FOUND", `Directory does not exist: ${resolved}`);
			if (session.scopedDirectory === resolved) return {
				scoped_directory: resolved,
				confirmed: true,
				already_approved: true
			};
			const reason = (args?.reason ?? args?.purpose ?? "").trim();
			if ((await showBlockingDialog({
				id: "bbmcp_scope",
				title: "Luzzi Blockbench MCP — file access",
				message: `${reason ? `本次操作需要访问目录。用途为${reason}\n\n` : ""}Allow MCP file access for this session?\n\n${resolved}\n\nOnly this folder becomes readable/writable by AI tools; nothing outside it is reachable.`,
				buttons: ["Allow this folder", "Deny"]
			}).result).index !== 0) throw new CommandError("E_SCOPE_DENIED", "User denied scoped directory access.");
			session.scopedDirectory = resolved;
			return {
				scoped_directory: resolved,
				confirmed: true
			};
		},
		revoke_scope: () => {
			const previous = session.scopedDirectory;
			session.scopedDirectory = null;
			return {
				ok: true,
				revoked: previous,
				scoped_directory: null,
				note: "File access revoked for this session."
			};
		},
		save_project: async (args) => {
			requireProject();
			const codec = Codecs?.project;
			const id = "project";
			if (!codec?.compile) throw new CommandError("E_UNSUPPORTED_FORMAT", "The .bbmodel project codec is unavailable.");
			const data = serialize(await codec.compile({ bitmaps: true }));
			return {
				ok: true,
				codec: id,
				...writeScopedFile(args.path, data, args.overwrite)
			};
		},
		export_model: async (args) => {
			requireProject();
			const { codec, id } = codecFor(args?.codec ?? "active");
			if (typeof codec.compile !== "function") throw new CommandError("E_UNSUPPORTED_FORMAT", `Codec "${id}" cannot compile.`);
			const data = serialize(await codec.compile(args?.options ?? {}));
			const written = writeScopedFile(args.path, data, args.overwrite);
			return {
				ok: true,
				codec: id,
				format: Format?.id ?? null,
				...written
			};
		}
	};
	function codecFor(name) {
		const codec = name === "active" ? Format?.codec : Object.hasOwn(Codecs, name) ? Codecs[name] : void 0;
		if (!codec) throw new CommandError("E_UNSUPPORTED_FORMAT", "Unavailable codec: " + name);
		return {
			codec,
			id: codec.id ?? name
		};
	}
	function invalid$2(message) {
		throw new CommandError("E_INVALID_PARAM", message);
	}
	function parseJson(content) {
		if (typeof content === "string") try {
			content = JSON.parse(content.replace(/^\uFEFF/, ""));
		} catch {
			invalid$2("Expected a JSON model. Compressed projects and binary codecs require file export.");
		}
		if (!content || typeof content !== "object" || Array.isArray(content) || content instanceof ArrayBuffer || ArrayBuffer.isView(content)) invalid$2("Expected a JSON object.");
		return content;
	}
	const png = /^data:image\/png;base64,/;
	function asPng(data) {
		if (data[0] !== 137 || data[1] !== 80 || data[2] !== 78 || data[3] !== 71) invalid$2("An external texture is not a PNG.");
		let b = "";
		for (let i = 0; i < data.length; i += 32768) b += String.fromCharCode(...data.subarray(i, i + 32768));
		return "data:image/png;base64," + btoa(b);
	}
	function prepare(model, project, file, bitmaps) {
		const resources = new Map();
		const notes = [];
		if (project) {
			if (bitmaps) invalid$2("For projects supply embedded textures in model.textures[].source.");
			if (!model.meta?.model_format || !model.meta?.format_version || !Array.isArray(model.elements)) invalid$2("A project needs meta.model_format, meta.format_version and elements.");
			if (model.textures && !Array.isArray(model.textures)) invalid$2("Expected project textures array.");
			delete model.editor_state;
			delete model.history;
			delete model.history_index;
			delete model.backgrounds;
			if (model.reference_images) model.reference_images = model.reference_images.filter((r) => png.test(r.source));
			for (const t of model.textures ?? []) {
				if (!png.test(t.source) && file && (t.relative_path || t.path)) t.source = asPng(readScopedFile(pathApi().resolve(pathApi().dirname(file), t.relative_path || t.path)));
				delete t.path;
				delete t.relative_path;
				if (!png.test(t.source)) invalid$2("Provide an embedded PNG for texture " + t.name + " or open a scoped project file.");
				t.internal = true;
			}
		} else {
			if (model.textures && (typeof model.textures !== "object" || Array.isArray(model.textures))) invalid$2("Java textures must be a resource map.");
			if (!Array.isArray(model.elements) && !model.parent) invalid$2("A Java model needs elements or a parent.");
			for (const [key, item] of Object.entries(model.textures ?? {})) {
				const link = typeof item === "string" ? item : item?.sprite;
				if (!link || typeof link !== "string") invalid$2("Invalid Java texture reference " + key);
				if (png.test(link) || link.startsWith("#")) continue;
				if (!/^(?:[a-z0-9_.-]+:)?[a-z0-9_./-]+$/i.test(link) || link.includes("..") || link.startsWith("/")) invalid$2("Expected a resource location or embedded PNG: " + key);
				const match = file?.match(/^(.*[\\/]assets[\\/])[^\\/]+[\\/]models[\\/]/i);
				const [ns, resource] = link.includes(":") ? link.split(":") : ["minecraft", link];
				let source = bitmaps && Object.hasOwn(bitmaps, link) ? bitmaps[link] : void 0;
				if (source && !png.test(source)) invalid$2("Expected a PNG data URL for " + link);
				if (!source && match) {
					const path = pathApi().resolve(match[1], ns, "textures", resource + ".png");
					try {
						source = asPng(readScopedFile(path));
					} catch (e) {
						if (!(e instanceof CommandError && e.code === "E_NOT_FOUND")) throw e;
					}
				}
				if (!source) {
					notes.push("Unresolved texture: " + link);
					continue;
				}
				resources.set(key, link);
				if (typeof item === "string") model.textures[key] = source;
				else item.sprite = source;
			}
		}
		for (const element of model.elements ?? []) {
			if (project && element.type && element.type !== "cube") continue;
			for (const key of ["from", "to"]) {
				const v = element?.[key];
				if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite)) invalid$2("Invalid element " + key);
			}
		}
		return {
			notes,
			resources
		};
	}
	async function importModel(args, file) {
		const model = parseJson(JSON.parse(JSON.stringify(args.model)));
		const project = args.codec === "project";
		const { notes, resources } = prepare(model, project, file, args.bitmaps);
		const format = project ? model.meta.model_format : "java_block";
		if (!Object.hasOwn(Formats, format)) throw new CommandError("E_UNSUPPORTED_FORMAT", "Missing format: " + format);
		const { codec } = codecFor(args.codec);
		const merge = args.mode === "merge";
		if (merge && (!Project || Format.id !== format)) invalid$2("Merge requires an active project with the same format.");
		if (merge && project && !model.resolution) invalid$2("Merge requires project resolution.");
		const method = merge && project ? "merge" : "parse";
		if (typeof codec[method] !== "function") throw new CommandError("E_UNSUPPORTED_FORMAT", "Codec cannot " + method + " JSON.");
		const info = {
			codec: args.codec,
			format,
			mode: merge ? "merge" : "new",
			notes
		};
		if (args.dry_run) return {
			...info,
			dry_run: true,
			elements: model.elements?.length ?? 0
		};
		const previous = Project;
		if (previous && (previous.locked || Undo.current_save)) invalid$2("The current tab is busy.");
		let tab;
		try {
			if (!merge) {
				if ((typeof setupProject === "function" ? setupProject : newProject)(Formats[format]) === false || !Project || previous === Project) throw new CommandError("E_BLOCKBENCH_ERROR", "Cannot create an import tab.");
			}
			tab = Project;
			const before = new Set(tab.textures ?? []);
			await codec[method](model, "", {
				resolve_parent: false,
				import_to_current_project: merge
			});
			const imported = (tab.textures ?? []).filter((t) => !before.has(t));
			for (const t of imported) {
				const link = resources.get(t.id) ?? resources.get(String(t.id).replace(/^\d+_/, ""));
				if (link) {
					const [ns, path] = link.includes(":") ? link.split(":") : ["minecraft", link];
					const parts = path.split("/");
					t.name = parts.pop() + ".png";
					t.folder = parts.join("/");
					t.namespace = ns;
				}
			}
			await Promise.all(imported.filter((t) => png.test(t.source) && t.img?.decode).map(async (t) => {
				try {
					await t.img.decode();
				} catch {
					notes.push("PNG not ready: " + t.name);
				}
			}));
			if (!merge && args.name) tab.name = args.name;
			return {
				...info,
				project_id: tab.uuid,
				name: tab.name,
				undoable: merge
			};
		} catch (error) {
			if (merge && tab === Project && Undo.current_save) Undo.cancelEdit(true);
			if (!merge && tab && tab !== previous) {
				await tab.close?.(true);
				previous?.select?.();
			}
			throw error;
		}
	}
	const projectTools = {
		create_project: (args) => ({
			...createProject(args),
			project_id: Project.uuid
		}),
		open_project: (args) => {
			const codec = args.codec ?? (/\.bbmodel$/i.test(args.path) ? "project" : "java_block");
			return importModel({
				model: parseJson(new TextDecoder().decode(readScopedFile(args.path))),
				codec,
				name: args.path.split(/[\\/]/).pop().replace(/\.(bbmodel|json)$/i, "")
			}, args.path);
		},
		apply_model_json: (args) => importModel(args),
		get_model_json: async (args) => {
			requireProject();
			const { codec, id } = codecFor(args.codec ?? "project");
			const project_id = Project.uuid;
			if (!codec.compile) throw new CommandError("E_UNSUPPORTED_FORMAT", "Codec cannot compile JSON.");
			const model = parseJson(await codec.compile({
				raw: true,
				bitmaps: args.bitmaps !== false,
				prevent_dialog: true
			}));
			if (Project?.uuid !== project_id) invalid$2("Project changed during JSON compilation.");
			const bitmaps = {};
			if (id === "java_block" && args.bitmaps) {
				const used = new Set(Object.values(model.textures ?? {}).map((v) => typeof v === "string" ? v : v.sprite));
				for (const t of Texture.all) {
					const link = t.javaTextureLink?.();
					if (link && used.has(link) && !t.error) bitmaps[link] = t.getDataURL();
				}
			}
			return {
				project_id,
				codec: id,
				model: JSON.parse(JSON.stringify(model)),
				...id === "java_block" && args.bitmaps ? { bitmaps } : {}
			};
		},
		set_project_meta: (args) => {
			requireProject();
			const w = args.texture_width ?? Project.texture_width, h = args.texture_height ?? Project.texture_height;
			const sx = w / Project.texture_width, sy = h / Project.texture_height;
			const resizing = sx !== 1 || sy !== 1;
			if (resizing && (Format.per_texture_uv_size || Cube.all.some((c) => c.box_uv))) invalid$2("Canvas scaling requires a shared face-UV project.");
			return withUndo({
				elements: resizing ? [...Cube.all] : [],
				uv_mode: true,
				luzzi_meta: true
			}, "Edit project metadata", () => {
				if (args.name !== void 0) Project.name = args.name;
				if (args.geometry_name !== void 0) Project.geometry_name = args.geometry_name;
				if (resizing) {
					for (const cube of Cube.all) for (const f of Object.values(cube.faces)) f.uv = [
						f.uv[0] * sx,
						f.uv[1] * sy,
						f.uv[2] * sx,
						f.uv[3] * sy
					];
					Project.texture_width = w;
					Project.texture_height = h;
					refreshCanvas();
				}
				return {
					project_id: Project.uuid,
					name: Project.name,
					texture_size: [w, h],
					uv_scaled: resizing ? [sx, sy] : null
				};
			});
		},
		project_scope: (args) => {
			if (args.action === "get") return { scoped_directory: session.scopedDirectory };
			if (args.action === "revoke") return fileTools.revoke_scope(args);
			if (!args.path) invalid$2("Directory request needs path.");
			return fileTools.propose_scoped_directory(args);
		},
		save_project: fileTools.save_project,
		export_model: fileTools.export_model
	};
	//#endregion
	//#region src/tools/geometry.ts
	function fail(message) {
		throw new CommandError("E_INVALID_PARAM", message);
	}
	function resolveTexture(ref) {
		if (typeof ref !== "string") return ref;
		const byId = Texture.all.find((t) => t.uuid === ref);
		if (byId) return byId.uuid;
		const matches = Texture.all.filter((t) => t.name === ref);
		if (matches.length !== 1) fail("Missing or ambiguous texture: " + ref);
		return matches[0].uuid;
	}
	function plan(operations) {
		const nodes = [...Group.all, ...Cube.all].map((el) => ({
			native: el,
			uuid: el.uuid,
			name: el.name,
			group: el instanceof Group,
			box: el.box_uv
		}));
		const ids = new Map(nodes.map((e) => [e.uuid, e]));
		const names = new Map();
		function index(node) {
			if (!names.has(node.name)) names.set(node.name, new Set());
			names.get(node.name).add(node);
		}
		for (const e of nodes) {
			index(e);
			e.parent = ids.get(e.native.parent?.uuid);
		}
		function ref(key) {
			const named = names.get(key);
			const byId = ids.get(key);
			if (!byId && named && named.size > 1) fail("Ambiguous name, use UUID or a local id: " + key);
			const node = byId ?? named?.values().next().value;
			if (!node || node.deleted) throw new CommandError("E_NOT_FOUND", "Unknown or deleted element: " + key);
			return node;
		}
		const touched = new Set();
		const removed = new Set();
		const steps = [];
		function remove(node) {
			if (node.native?.children?.some((c) => !(c instanceof Group || c instanceof Cube))) fail("Group contains non-cube elements and cannot be deleted by this tool.");
			node.deleted = true;
			names.get(node.name)?.delete(node);
			touched.add(node);
			removed.add(node);
			for (const child of nodes) if (!child.deleted && child.parent === node) remove(child);
		}
		for (const input of operations) {
			const { op, id, ref: key, parent, ...raw } = input;
			const create = op === "create_group" || op === "create_cube";
			const patch = op === "set_face" ? { faces: { [raw.face]: Object.fromEntries(Object.entries(raw).filter(([k]) => k !== "face")) } } : raw;
			if (id === "root" || id && (ids.has(id) || names.get(id)?.size)) fail("Duplicate or reserved local id: " + id);
			const node = create ? {
				id,
				name: raw.name,
				group: op === "create_group",
				box: Project.box_uv
			} : ref(key);
			if (op === "delete") {
				remove(node);
				steps.push({
					node,
					op,
					patch
				});
				continue;
			}
			if (patch.name === "root" && node.group) fail("The name root is reserved for the outliner root.");
			if (node.group && Object.keys(patch).some((k) => ![
				"name",
				"origin",
				"rotation",
				"visibility",
				"export",
				"color"
			].includes(k))) fail("Group cannot receive cube or face fields: " + node.name);
			if (!node.group) {
				const hasUv = Object.values(patch.faces ?? {}).some((f) => f.uv || f.rotation !== void 0);
				if (hasUv && patch.box_uv === void 0) patch.box_uv = false;
				if (patch.box_uv !== void 0) node.box = patch.box_uv;
				if (node.box && hasUv) fail("Explicit face UVs are incompatible with box_uv.");
				if (patch.box_uv !== void 0 && Format.optional_box_uv === false && Boolean(Format.box_uv) !== patch.box_uv) fail("This format does not support the requested UV mode.");
				if (create && patch.autouv === void 0) patch.autouv = 0;
				if (hasUv && patch.autouv === void 0) patch.autouv = 0;
				if (patch.texture !== void 0) patch.texture = resolveTexture(patch.texture);
				for (const f of Object.values(patch.faces ?? {})) if (f.texture !== void 0) f.texture = resolveTexture(f.texture);
			}
			const target = parent === "root" || !parent ? void 0 : ref(parent);
			if (target && !target.group) fail("Parent is not a group: " + parent);
			if (create || parent !== void 0) {
				let depth = 0;
				for (let p = target; p; p = p.parent) if (p === node || ++depth > 512) fail("Cycle or excessive depth in group hierarchy.");
				node.parent = target;
				patch.reparent = true;
			}
			if (create) {
				nodes.push(node);
				if (id) ids.set(id, node);
			} else if (raw.name) {
				names.get(node.name)?.delete(node);
				node.name = raw.name;
			}
			index(node);
			touched.add(node);
			steps.push({
				node,
				op,
				patch,
				parent: target
			});
		}
		return {
			steps,
			touched: [...touched],
			removed
		};
	}
	function apply(args) {
		requireProject();
		const { steps, touched, removed } = plan(args.operations);
		const created = touched.filter((n) => !n.native && !n.deleted);
		const existing = touched.filter((n) => n.native);
		const updated = existing.filter((n) => !n.deleted).map((n) => n.uuid);
		const deleted = [...removed].filter((n) => n.uuid).map((n) => n.uuid);
		const result = () => ({
			project_id: Project.uuid,
			dry_run: !!args.dry_run,
			operations: steps.length,
			created: created.map((n) => ({
				id: n.id,
				uuid: n.native?.uuid,
				name: n.native?.name ?? n.name,
				type: n.group ? "group" : "cube"
			})),
			updated,
			deleted
		});
		if (args.dry_run) return result();
		const label = args.undo_label ?? "Luzzi: edit elements";
		return withUndo({
			elements: existing.filter((n) => !n.group).map((n) => n.native),
			groups: existing.filter((n) => n.group).map((n) => n.native),
			outliner: true
		}, label, (track) => {
			for (const { node, op, patch, parent } of steps) {
				if (op === "delete") {
					node.native.remove(false);
					continue;
				}
				const { faces, texture, reparent, ...attrs } = patch;
				if (!node.native) {
					const element = node.group ? new Group(attrs) : new Cube(attrs);
					node.native = element;
					track.addElements([element]);
					try {
						element.init();
					} catch (error) {
						element.remove(false);
						throw error;
					}
				}
				const native = node.native;
				if (reparent) native.addTo(parent?.native ?? "root");
				Object.assign(native, attrs);
				if (!node.group) {
					if (attrs.autouv && !native.box_uv) native.mapAutoUV?.();
					for (const direction of FACE_NAMES) {
						const face = native.faces[direction];
						if (texture !== void 0) face.texture = texture;
						if (faces?.[direction]) Object.assign(face, faces[direction]);
					}
				}
			}
			refreshCanvas(touched.filter((n) => !n.deleted).map((n) => n.native));
			return {
				...result(),
				undo_label: label
			};
		});
	}
	const ZERO = [
		0,
		0,
		0
	];
	const v3 = (map) => [
		map(0),
		map(1),
		map(2)
	];
	function transform$1(args, duplicate) {
		requireProject();
		const data = getElements({});
		const rows = [...data.groups, ...data.cubes];
		const byId = new Map(rows.map((x) => [x.uuid, x]));
		const requested = new Set(resolveRefs(rows, args.refs).map((id) => byId.get(id)));
		const roots = [...requested].filter((x) => {
			for (let p = byId.get(x.parent); p; p = byId.get(p.parent)) if (requested.has(p)) return false;
			return true;
		});
		const pivot = args.pivot ?? ZERO;
		const scale = args.scale ?? [
			1,
			1,
			1
		];
		if (scale.some((x) => x <= 0)) fail("Scale components must be positive. Use mirror for reflection.");
		const uniform = scale.every((x) => x === scale[0]);
		const axis = [
			"x",
			"y",
			"z"
		].indexOf(args.mirror);
		const mirror = (p) => v3((i) => i === axis ? 2 * pivot[i] - p[i] : p[i]);
		const operations = [];
		const reserved = new Set(rows.flatMap((n) => [n.name, n.uuid]));
		for (let k = 1; k <= (args.count ?? 1); k++) for (const root of roots) {
			const delta = v3((i) => (args.offset ?? args.translate ?? ZERO)[i] * k);
			const angles = v3((i) => (args.rotate ?? ZERO)[i] * k);
			const anchor = mirror(root.origin);
			const moved = rotatePoint(v3((i) => pivot[i] + (anchor[i] - pivot[i]) * scale[i]), pivot, angles);
			const shift = (p) => {
				const q = mirror(p);
				return v3((i) => moved[i] + delta[i] + (q[i] - anchor[i]) * scale[i]);
			};
			function visit(node, parent) {
				if (!node) fail("Subtree has unsupported non-cube elements.");
				if (!uniform && node.inflate) fail("Non-uniform scaling cannot preserve a single inflate value.");
				if (!uniform && node.rotation.some((a) => a !== 0)) fail("Non-uniform scaling would shear this subtree.");
				if (operations.length >= 1e4) fail("More than 10000 affected elements. Split the selection.");
				let id = "copy_" + operations.length;
				while (reserved.has(id)) id += "_";
				reserved.add(id);
				const rotation = v3((i) => axis < 0 || axis === i ? node.rotation[i] : -node.rotation[i]);
				const patch = duplicate ? {
					op: node.from ? "create_cube" : "create_group",
					id,
					parent,
					name: node.name + (args.suffix ?? "_copy") + ((args.count ?? 1) > 1 ? k : ""),
					visibility: node.visibility,
					color: node.color,
					export: node.export
				} : {
					op: "update",
					ref: node.uuid
				};
				patch.origin = shift(node.origin);
				patch.rotation = node === root && angles.some(Boolean) ? composeRotation(rotation, angles) : rotation;
				if (node.from) {
					const from = shift(node.from), to = shift(node.to);
					if (axis >= 0) [from[axis], to[axis]] = [to[axis], from[axis]];
					Object.assign(patch, {
						from,
						to,
						inflate: node.inflate * (uniform ? scale[0] : 1)
					});
					if (duplicate || axis >= 0) {
						const faces = JSON.parse(JSON.stringify(node.faces));
						if (axis >= 0) {
							const [a, b] = [
								["west", "east"],
								["up", "down"],
								["north", "south"]
							][axis];
							[faces[a], faces[b]] = [faces[b], faces[a]];
							for (const [key, f] of Object.entries(faces)) {
								const i = (key === "up" || key === "down" ? axis === 0 : axis !== 1) !== (f.rotation % 180 !== 0) ? 0 : 1;
								[f.uv[i], f.uv[i + 2]] = [f.uv[i + 2], f.uv[i]];
								if (f.cullface === a) f.cullface = b;
								else if (f.cullface === b) f.cullface = a;
							}
						}
						if (node.box_uv) for (const f of Object.values(faces)) {
							delete f.uv;
							delete f.rotation;
						}
						Object.assign(patch, {
							faces,
							stretch: node.stretch,
							box_uv: node.box_uv,
							uv_offset: node.uv_offset ?? void 0,
							autouv: 0,
							mirror_uv: node.box_uv && axis === 0 ? !node.mirror_uv : node.mirror_uv,
							shade: node.shade,
							rescale: node.rescale
						});
					}
				}
				operations.push(patch);
				for (const uuid of node.children ?? []) visit(byId.get(uuid), id);
			}
			visit(root, args.parent ?? root.parent ?? "root");
		}
		return apply({
			operations,
			dry_run: args.dry_run,
			undo_label: duplicate ? "Duplicate elements" : "Transform elements"
		});
	}
	const geometryTools = {
		apply_operations: apply,
		transform_elements: (args) => transform$1(args, false),
		duplicate_elements: (args) => transform$1(args, true),
		measure_model: (args) => {
			requireProject();
			const snapshot = snapshotElements();
			const measured = measureModel(snapshot, resolveRefs(snapshot, args.refs));
			const cubes = snapshot.filter((e) => e.type === "cube");
			return {
				...measured,
				project_counts: {
					groups: snapshot.length - cubes.length,
					cubes: cubes.length,
					rotated: cubes.filter((c) => c.rotation.some(Boolean)).length,
					planes: cubes.filter((c) => signedExtent(c).filter((v) => v === 0).length === 1).length,
					inverted: cubes.filter((c) => signedExtent(c).some((v) => v < 0)).length
				}
			};
		}
	};
	//#endregion
	//#region src/tools/quality.ts
	function resolvedTexture(face) {
		if (face.texture === null) return null;
		return (face.getTexture?.())?.uuid ?? face.texture?.uuid ?? face.texture ?? false;
	}
	function textureSheet(tex, frame) {
		let rgba;
		let attempted = false;
		const width = tex.width || tex.canvas?.width;
		const height = tex.height || tex.canvas?.height;
		const frames = tex.frameCount || 1;
		return {
			id: tex.uuid,
			width,
			height,
			frames,
			frame: frames === 1 ? 0 : frame ?? tex.currentFrame ?? 0,
			uvWidth: tex.getUVWidth?.() ?? (Format.per_texture_uv_size ? tex.uv_width : Project.texture_width),
			uvHeight: tex.getUVHeight?.() ?? (Format.per_texture_uv_size ? tex.uv_height : Project.texture_height),
			pixels: () => {
				if (attempted) return rgba;
				attempted = true;
				if (tex.error || width * height > 16777216) return;
				try {
					const canvas = tex.canvas ?? tex.getCanvas?.();
					if (canvas?.width === width && canvas.height === height) rgba = canvas.getContext("2d")?.getImageData(0, 0, width, height).data;
					return rgba;
				} catch {
					return;
				}
			}
		};
	}
	function snapshot(frame) {
		requireProject();
		const nodes = snapshotElements();
		const cubes = new Map(Cube.all.map((c) => [c.uuid, c]));
		for (const node of nodes) {
			const cube = cubes.get(node.uuid);
			if (!cube) continue;
			node.faces = {};
			for (const dir of FACE_NAMES) {
				const f = cube.faces[dir];
				if (f) node.faces[dir] = {
					uv: f.uv,
					rotation: f.rotation,
					enabled: f.enabled,
					texture: resolvedTexture(f)
				};
			}
		}
		return {
			nodes,
			sheets: Texture.all.map((t) => textureSheet(t, frame))
		};
	}
	const qualityTools = {
		check_model: (args) => {
			const { nodes, sheets } = snapshot();
			for (const rule of Object.keys(args.rules ?? {})) if (!Object.hasOwn(RULES, rule)) throw new CommandError("E_INVALID_PARAM", "Unknown rule: " + rule, { available: Object.keys(RULES) });
			const profile = args.profile && args.profile !== "auto" ? args.profile : /java_block|bedrock|geckolib|modded_entity/.test(Format.id) ? "minecraft" : "generic";
			return {
				project_id: Project.uuid,
				...inspectModel(nodes, sheets, {
					...args,
					profile
				})
			};
		},
		analyze_texel_density: (args) => {
			const { nodes, sheets } = snapshot(args.frame);
			return {
				project_id: Project.uuid,
				...analyzeTexelDensity(nodes, sheets, {
					...args,
					refs: resolveRefs(nodes, args.refs)
				})
			};
		}
	};
	//#endregion
	//#region src/tools/uv.ts
	function invalid$1(message) {
		throw new CommandError("E_INVALID_PARAM", message);
	}
	function textureByName(ref) {
		return findTexture(ref) ?? invalid$1("Unknown texture: " + ref);
	}
	function selected(refs) {
		const cubes = refs ? [...new Set(refs.map(requireCube))] : [...Cube.all];
		if (!cubes.length) invalid$1("No cubes selected.");
		return cubes;
	}
	function allIslands() {
		const sheets = new Map(Texture.all.map((t) => [t.uuid, textureSheet(t)]));
		return collectUvIslands(Cube.all.map((c) => ({
			uuid: c.uuid,
			name: c.name,
			from: c.from,
			to: c.to,
			stretch: c.stretch,
			inflate: c.inflate,
			faces: Object.fromEntries(FACE_NAMES.map((side) => {
				const f = c.faces[side];
				return [side, {
					uv: f.uv,
					rotation: f.rotation,
					texture: resolvedTexture(f),
					enabled: f.enabled
				}];
			}))
		})), Project.texture_width, Project.texture_height, sheets);
	}
	function mapImage(args, islands, texture) {
		const sheet = texture ? textureSheet(texture.raw) : void 0;
		const w = sheet?.uvWidth ?? Project.texture_width, h = sheet?.uvHeight ?? Project.texture_height;
		const scale = (args.max_edge ?? 512) / Math.max(w, h, 1);
		const out = document.createElement("canvas");
		out.width = Math.max(1, Math.round(w * scale));
		out.height = Math.max(1, Math.round(h * scale));
		const ctx = out.getContext("2d");
		ctx.imageSmoothingEnabled = false;
		ctx.fillStyle = "#20242b";
		ctx.fillRect(0, 0, out.width, out.height);
		if (texture && sheet) {
			const fh = sheet.height / sheet.frames;
			texture.read((_, canvas) => ctx.drawImage(canvas, 0, sheet.frame * fh, sheet.width, fh, 0, 0, out.width, out.height));
		}
		ctx.lineWidth = Math.max(1, Math.min(3, scale / 4));
		ctx.font = "11px monospace";
		islands.forEach((island, index) => {
			const hue = index * 137.508 % 360;
			const [u, v] = island.bounds;
			ctx.strokeStyle = "hsl(" + hue + " 90% 65%)";
			ctx.strokeRect(u * scale, v * scale, island.uv_size[0] * scale, island.uv_size[1] * scale);
			if (args.labels !== false && scale >= 2) {
				ctx.fillStyle = "hsl(" + hue + " 90% 75%)";
				ctx.fillText(island.cube + "." + island.face, u * scale + 2, v * scale + 10);
			}
		});
		return {
			texture: texture?.uuid ?? null,
			width: out.width,
			height: out.height,
			islands: islands.length,
			mime: "image/png",
			data_url: out.toDataURL("image/png")
		};
	}
	function layout(args) {
		requireProject();
		const texture = args.texture ? textureByName(args.texture) : void 0;
		const wanted = args.cubes ? new Set(selected(args.cubes).map((c) => c.uuid)) : null;
		const islands = allIslands().filter((i) => (!wanted || wanted.has(i.cube_uuid)) && (!texture || texture.uuid === i.texture));
		const overlap = args.include_overlaps === false ? void 0 : findUvOverlaps(islands);
		const sheets = Texture.all.filter((t) => !texture || texture.uuid === t.uuid).map((t) => {
			const s = textureSheet(t);
			return {
				texture: t.uuid,
				uv_size: [s.uvWidth, s.uvHeight],
				bitmap_size: [s.width, s.height],
				frame: s.frame,
				frames: s.frames
			};
		});
		const start = args.offset ?? 0, end = start + (args.limit ?? 250);
		const ids = new Set(islands.map((i) => i.texture).filter(Boolean));
		if (args.image && !texture && ids.size > 1) invalid$1("Specify texture for a UV image with several atlases.");
		const backdrop = texture ?? (ids.size === 1 ? findTexture([...ids][0]) : void 0);
		return {
			project_id: Project.uuid,
			unit: "uv",
			sheets,
			project_uv_size: [Project.texture_width, Project.texture_height],
			islands: islands.slice(start, end),
			next_offset: end < islands.length ? end : null,
			overlaps: overlap?.pairs,
			summary: {
				islands: islands.length,
				out_of_bounds: islands.filter((i) => i.out_of_bounds).length,
				shared_regions: overlap?.shared,
				partial_pairs: overlap?.partial,
				overlaps_truncated: overlap?.truncated
			},
			map: args.image ? mapImage(args, islands, backdrop) : void 0
		};
	}
	function checkMode(mode) {
		if (Format.optional_box_uv === false && Boolean(Format.box_uv) !== (mode === "box")) invalid$1("This format does not support the requested UV mode.");
	}
	function mapOrPack(args) {
		requireProject();
		if (args.faces) invalid$1("Use cubes for auto and pack, faces for transform.");
		const mode = resolveUvMode(args.mode);
		checkMode(mode);
		const filter = args.texture ? textureByName(args.texture) : void 0;
		const wanted = new Map(selected(args.cubes).map((c) => [c.uuid, c]));
		const islands = allIslands();
		const byCube = new Map();
		const assigned = new Set();
		for (const i of islands) {
			if (!wanted.has(i.cube_uuid) || filter && filter.uuid !== i.texture) continue;
			if (i.texture) assigned.add(i.texture);
			if (!byCube.has(i.cube_uuid)) byCube.set(i.cube_uuid, {});
			byCube.get(i.cube_uuid)[i.face] = i.rotation;
		}
		if (!byCube.size) invalid$1("No enabled faces match the selection.");
		const cubes = [...byCube.keys()].map((id) => wanted.get(id));
		if (islands.filter((i) => byCube.has(i.cube_uuid) && filter && i.texture !== filter.uuid).length && (mode === "box" || args.action === "auto" || cubes.some((c) => c.box_uv))) invalid$1("This mapping would change faces on another texture. Use face UVs or select whole cubes.");
		if (args.action === "auto") return withUndo({ elements: cubes }, "Auto UV", () => {
			for (const c of cubes) {
				const inactive = FACE_NAMES.filter((side) => byCube.get(c.uuid)[side] === void 0).map((side) => ({
					side,
					uv: [...c.faces[side].uv],
					rotation: c.faces[side].rotation
				}));
				c.box_uv = mode === "box";
				c.autouv = 1;
				c.mapAutoUV();
				for (const { side, uv, rotation } of inactive) {
					c.faces[side].uv = uv;
					c.faces[side].rotation = rotation;
				}
			}
			refreshCanvas(cubes);
			return {
				mode,
				updated: cubes.map((c) => c.uuid)
			};
		});
		if (assigned.size > 1) invalid$1("Select a single texture when packing several atlases.");
		const texture = filter ?? (assigned.size ? textureByName([...assigned][0]) : Texture.all.length === 1 ? findTexture() : void 0);
		const sheet = texture && textureSheet(texture.raw);
		const w = sheet?.uvWidth ?? Project.texture_width, h = sheet?.uvHeight ?? Project.texture_height;
		const padding = args.padding ?? 1;
		const startY = (args.preserve_others === false ? [] : islands.filter((i) => !byCube.has(i.cube_uuid) && (!i.texture || !texture || i.texture === texture.uuid))).reduce((v, i) => Math.max(v, Math.ceil(i.bounds[3] + padding)), 0);
		const plan = planUvPack(cubes.map((c) => ({
			uuid: c.uuid,
			name: c.name,
			faces: byCube.get(c.uuid),
			from: mode === "box" ? c.from : [
				0,
				0,
				0
			],
			to: mode === "box" ? c.to : signedExtent(c)
		})), {
			mode,
			texW: w,
			padding,
			startY
		});
		const used = plan.used;
		const resize = used[0] > w || used[1] > h;
		if (resize && !args.auto_resize) invalid$1("Packed UV extent " + used.join("x") + " exceeds " + w + "x" + h + ".");
		if (resize && (Format.per_texture_uv_size || Texture.all.length > 1 || texture?.raw.layers_enabled || sheet && (sheet.frames !== 1 || sheet.width !== w || sheet.height !== h))) invalid$1("Auto-resize requires a single flat, static atlas with a 1:1 project UV canvas.");
		const target = used.map((extent, i) => {
			const value = Math.max(i ? h : w, extent);
			return resize && args.power_of_two !== false ? nextPowerOfTwo(value) : value;
		});
		if (Math.max(...used) > (args.max_size ?? 8192) || resize && Math.max(...target) > (args.max_size ?? 8192)) invalid$1("Packing would exceed max_size.");
		return withUndo({
			elements: cubes,
			uv_mode: resize,
			textures: resize && texture ? [texture.raw] : [],
			bitmap: resize && !!texture
		}, "Pack UV", () => {
			if (resize) {
				if (texture) texture.edit((ctx, canvas) => {
					const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
					texture.raw.width = canvas.width = target[0];
					texture.raw.height = canvas.height = target[1];
					ctx.putImageData(pixels, 0, 0);
				}, "Expand atlas");
				Project.texture_width = target[0];
				Project.texture_height = target[1];
			}
			for (const item of plan.items) {
				const cube = wanted.get(item.uuid);
				cube.autouv = 0;
				cube.box_uv = mode === "box";
				if ("uv_offset" in item) cube.uv_offset = item.uv_offset;
				else for (const { face, uv } of item.faces) {
					const old = cube.faces[face].uv;
					if (old[2] < old[0]) [uv[0], uv[2]] = [uv[2], uv[0]];
					if (old[3] < old[1]) [uv[1], uv[3]] = [uv[3], uv[1]];
					cube.faces[face].uv = uv;
				}
			}
			refreshCanvas(cubes);
			return {
				mode,
				packed: cubes.length,
				used,
				uv_size: target,
				texture: texture?.uuid ?? null
			};
		});
	}
	function transform(args) {
		requireProject();
		checkMode("face");
		if (!args.faces?.length || args.cubes) invalid$1("UV transform requires explicit faces.");
		const filter = args.texture ? textureByName(args.texture) : void 0;
		const entries = args.faces.map(({ cube: ref, face: side }) => {
			const cube = requireCube(ref), face = cube.faces[side];
			const id = resolvedTexture(face);
			if (id === null || face.enabled === false) invalid$1("Face is disabled.");
			if (filter && filter.uuid !== id) invalid$1("Face does not belong to this texture.");
			const texture = id && textureByName(id);
			return {
				cube,
				face,
				sheet: texture ? textureSheet(texture.raw) : void 0
			};
		});
		const bounds = [
			Infinity,
			Infinity,
			-Infinity,
			-Infinity
		];
		for (const { face } of entries) for (let i = 0; i < 2; i++) {
			bounds[i] = Math.min(bounds[i], face.uv[i], face.uv[i + 2]);
			bounds[i + 2] = Math.max(bounds[i + 2], face.uv[i], face.uv[i + 2]);
		}
		const pivot = args.pivot ?? [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];
		const [dx, dy] = args.translate ?? [0, 0], [sx, sy] = args.scale ?? [1, 1];
		const turns = Number(args.rotate ?? "0") / 90;
		const point = (u, v) => {
			let x = (u - pivot[0]) * sx, y = (v - pivot[1]) * sy;
			for (let k = 0; k < turns; k++) [x, y] = [-y, x];
			return [x + pivot[0] + dx, y + pivot[1] + dy];
		};
		const next = entries.map(({ cube, face, sheet }) => {
			const [a, b, c, d] = face.uv;
			const [x, y] = point(a, b), [z, w] = point(c, d);
			const uv = [
				[
					x,
					y,
					z,
					w
				],
				[
					z,
					y,
					x,
					w
				],
				[
					z,
					w,
					x,
					y
				],
				[
					x,
					w,
					z,
					y
				]
			][turns];
			const rotation = ((face.rotation ?? 0) + 360 - turns * 90) % 360;
			const width = sheet?.uvWidth ?? Project.texture_width, height = sheet?.uvHeight ?? Project.texture_height;
			if (args.clamp_to_texture !== false && uv.some((v, i) => v < 0 || v > (i % 2 ? height : width))) invalid$1("Transformed UV leaves texture bounds.");
			return {
				cube,
				face,
				uv,
				rotation
			};
		});
		const cubes = [...new Set(next.map((e) => e.cube))];
		return withUndo({ elements: cubes }, "Transform UV", () => {
			for (const { cube, face, uv, rotation } of next) {
				cube.box_uv = false;
				cube.autouv = 0;
				face.uv = uv;
				face.rotation = rotation;
			}
			refreshCanvas(cubes);
			return { updated: cubes.map((c) => c.uuid) };
		});
	}
	const uvTools = {
		get_uv_layout: layout,
		edit_uv: (args) => args.action === "transform" ? transform(args) : mapOrPack(args)
	};
	//#endregion
	//#region src/tools/paint.ts
	function textureOrThrow(ref) {
		requireProject();
		const texture = findTexture(ref);
		if (!texture) throw new CommandError("E_NOT_FOUND", ref ? `Texture not found: ${ref}` : "No texture — call ensure_texture first.");
		return texture;
	}
	function imageOf(texture) {
		return texture.read((ctx, canvas) => ctx.getImageData(0, 0, canvas.width, canvas.height));
	}
	function revisionOf(texture) {
		return texture.read((ctx, canvas) => revisionFromPixels(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height));
	}
	function assertRevision(texture, expected) {
		if (!expected) return;
		const actual = revisionOf(texture);
		if (actual !== expected) throw new CommandError("E_PARTIAL_FORBIDDEN", "Texture changed since it was read; read get_texture again and redo the edit.", {
			expected,
			actual
		});
	}
	function rgbaOf(color) {
		if (color === null) return [
			0,
			0,
			0,
			0
		];
		const parsed = parseColor(color);
		if (!parsed?.every(Number.isFinite)) throw new CommandError("E_INVALID_PARAM", `Invalid CSS color: ${color}`);
		return parsed;
	}
	function setPixel(image, x, y, rgba) {
		if (x < 0 || y < 0 || x >= image.width || y >= image.height) return false;
		image.data.set(rgba, (y * image.width + x) * 4);
		return true;
	}
	function getPixel(image, x, y) {
		if (x < 0 || y < 0 || x >= image.width || y >= image.height) return [
			0,
			0,
			0,
			0
		];
		const i = (y * image.width + x) * 4;
		return [
			image.data[i],
			image.data[i + 1],
			image.data[i + 2],
			image.data[i + 3]
		];
	}
	const internal = {
		ensure_texture: (args) => {
			requireProject();
			const name = args?.name ?? "texture";
			const width = args?.width ?? Project.texture_width;
			const height = args?.height ?? Project.texture_height;
			const existing = findTexture(name);
			if (existing) return {
				ok: true,
				existing: true,
				uuid: existing.uuid,
				name: existing.name,
				size: [existing.width, existing.height]
			};
			return withUndo({
				textures: [],
				bitmap: true
			}, `ensure_texture ${name}`, (track) => {
				const texture = createTexture({
					name,
					width,
					height,
					fill: args?.fill
				});
				track.addTextures([texture.raw]);
				return {
					ok: true,
					existing: false,
					uuid: texture.uuid,
					name: texture.name,
					size: [width, height]
				};
			});
		},
		assign_texture: (args) => {
			requireProject();
			const texture = textureOrThrow(args?.texture);
			const cubes = args.cubes.map((ref) => requireCube(ref));
			if (args.faces && cubes.some((c) => c.box_uv)) invalid("Assign a whole box-UV cube or switch to face UVs.");
			return withUndo({ elements: cubes }, "Assign texture", () => {
				for (const cube of cubes) for (const [key, f] of Object.entries(cube.faces)) if (f.texture !== null && f.enabled !== false && (!args.faces || args.faces.includes(key))) f.texture = texture.uuid;
				refreshCanvas(cubes.map((c) => ({ uuid: c.uuid })));
				return {
					ok: true,
					undo_label: "Assign texture",
					cubes: cubes.length,
					faces: args?.faces ?? "all"
				};
			});
		},
		import_texture_png: async (args) => {
			requireProject();
			const active = Project;
			const bytes = readScopedFile(args.path);
			if (![
				137,
				80,
				78,
				71,
				13,
				10,
				26,
				10
			].every((value, i) => bytes[i] === value)) invalid("Expected a PNG file.");
			let binary = "";
			for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + 32768)));
			const dataUrl = `data:image/png;base64,${btoa(binary)}`;
			const image = await new Promise((resolve, reject) => {
				const img = new Image();
				img.onload = () => resolve(img);
				img.onerror = () => reject(new CommandError("E_INVALID_PARAM", "PNG decode failed."));
				img.src = dataUrl;
			});
			if (Project !== active) throw new CommandError("E_INVALID_PARAM", "Project changed while decoding the PNG.");
			if (!args.texture && findTexture(args.name ?? "imported_texture")) throw new CommandError("E_INVALID_PARAM", "Provide a unique name or a target texture UUID.");
			const existing = args?.texture ? textureOrThrow(args.texture) : void 0;
			if (existing) {
				writable(existing);
				assertRevision(existing, args?.expected_revision);
			}
			return withUndo({
				textures: existing ? [existing.raw] : [],
				bitmap: true
			}, "import_texture_png", (track) => {
				const target = existing ?? createTexture({
					name: args?.name ?? "imported_texture",
					width: image.naturalWidth,
					height: image.naturalHeight,
					fill: "rgba(0,0,0,0)"
				});
				track.addTextures([target.raw]);
				target.edit((ctx, canvas) => {
					target.raw.width = canvas.width = image.naturalWidth;
					target.raw.height = canvas.height = image.naturalHeight;
					ctx.imageSmoothingEnabled = false;
					ctx.clearRect(0, 0, canvas.width, canvas.height);
					ctx.drawImage(image, 0, 0);
				}, "import_texture_png");
				refreshCanvas();
				return {
					ok: true,
					undo_label: "import_texture_png",
					name: target.name,
					uuid: target.uuid,
					size: [image.naturalWidth, image.naturalHeight],
					bytes: bytes.byteLength,
					revision: revisionOf(target)
				};
			});
		},
		export_texture_png: (args) => {
			requireProject();
			const texture = textureOrThrow(args?.texture);
			const encoded = texture.toDataURL(Math.max(texture.width, texture.height)).split(",", 2)[1] ?? "";
			const binary = atob(encoded);
			const bytes = new Uint8Array(binary.length);
			for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
			const written = writeScopedFile(args.path, bytes, args.overwrite);
			return {
				ok: true,
				name: texture.name,
				size: [texture.width, texture.height],
				...written
			};
		}
	};
	function invalid(message) {
		throw new CommandError("E_INVALID_PARAM", message);
	}
	function targetTexture(args) {
		let ref = args.texture;
		const face = args.face ?? args.edits?.find((e) => e.face)?.face;
		if (face && !ref) {
			const id = resolvedTexture(requireCube(face.cube).faces[face.face]);
			if (!id) invalid("This face has no texture. Assign one or specify an atlas.");
			ref = id;
		}
		return textureOrThrow(ref);
	}
	function area(texture, image, params, frame) {
		let [ox, oy, width, height] = params.rect ?? [
			0,
			0,
			image.width,
			image.height
		];
		let xy = (x, y) => [x + ox, y + oy];
		if (params.face) {
			if (params.rect) invalid("Choose a face or a rect.");
			const f = requireCube(params.face.cube).faces[params.face.face];
			const ref = resolvedTexture(f);
			if (ref === null || f.enabled === false) invalid("Face is disabled.");
			if (ref && ref !== texture.uuid) invalid("Face references a different texture.");
			const sheet = textureSheet(texture.raw, frame);
			if (sheet.frame >= sheet.frames) invalid("Animation frame out of range.");
			const uv = atlasUv(f.uv, sheet);
			if (!uv.every(Number.isFinite) || uv[0] === uv[2] || uv[1] === uv[3] || f.uv.some((v, i) => v < 0 || v > (i % 2 ? sheet.uvHeight : sheet.uvWidth))) invalid("Face has a collapsed or out-of-range UV.");
			const space = resolveFaceSpace(uv, f.rotation);
			width = space.width;
			height = space.height;
			xy = (x, y) => faceLocalToAtlas(space, x, y);
		} else if (frame !== void 0) {
			const sheet = textureSheet(texture.raw, frame);
			const h = sheet.height / sheet.frames;
			if (frame >= sheet.frames || !Number.isInteger(h)) invalid("Invalid animation frame.");
			if (!params.rect) height = h;
			if (oy < 0 || oy + height > h) invalid("Rect exceeds the requested frame.");
			oy += frame * h;
		}
		if (![
			ox,
			oy,
			width,
			height
		].every(Number.isInteger) || ox < 0 || oy < 0 || width <= 0 || height <= 0 || !params.face && (ox + width > image.width || oy + height > image.height)) invalid("Invalid pixel rect.");
		return {
			width,
			height,
			read: (x, y) => getPixel(image, ...xy(x, y)),
			write: (x, y, color) => {
				if (x < 0 || x >= width || y < 0 || y >= height || !setPixel(image, ...xy(x, y), color)) invalid("Pixel outside target: " + x + "," + y);
			}
		};
	}
	function eachPixel(a, fn) {
		for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) fn(x, y);
	}
	function checkBounds(a, x, y) {
		if (x < 0 || x >= a.width || y < 0 || y >= a.height) invalid("Pixel outside target: " + x + "," + y);
	}
	function draw(target, op, source) {
		const { width: w, height: h, write, read } = target;
		if (op.type === "pixels") for (const p of op.pixels) write(p.x, p.y, rgbaOf(p.color));
		else if (op.type === "grid") {
			const rows = op.rows.map((row) => Array.from(row));
			if (rows.length !== h || rows.some((row) => row.length !== w)) invalid("Expected pixel grid " + w + "x" + h);
			const palette = new Map(Object.entries(op.palette).map(([k, v]) => [k, rgbaOf(v)]));
			eachPixel(target, (x, y) => write(x, y, palette.get(rows[y][x]) ?? invalid("Unknown grid symbol: " + rows[y][x])));
		} else if (op.type === "fill") {
			const color = rgbaOf(op.color);
			eachPixel(target, (x, y) => write(x, y, color));
		} else if (op.type === "rect" || op.type === "ellipse") {
			checkBounds(target, op.x, op.y);
			checkBounds(target, op.x + op.width - 1, op.y + op.height - 1);
			const color = rgbaOf(op.color);
			for (let y = 0; y < op.height; y++) for (let x = 0; x < op.width; x++) if (op.type === "rect" || ((2 * x + 1) / op.width - 1) ** 2 + ((2 * y + 1) / op.height - 1) ** 2 <= 1) write(op.x + x, op.y + y, color);
		} else if (op.type === "line") {
			checkBounds(target, op.x, op.y);
			checkBounds(target, op.x2, op.y2);
			const color = rgbaOf(op.color), width = op.width ?? 1;
			if (width > Math.max(w, h)) invalid("Line width exceeds target.");
			const n = Math.max(Math.abs(op.x2 - op.x), Math.abs(op.y2 - op.y), 1);
			if (n * width * width > 64e6) invalid("Stroke too large. Use fill or rect.");
			for (let k = 0; k <= n; k++) {
				const x0 = Math.round(op.x + (op.x2 - op.x) * k / n) - Math.floor(width / 2);
				const y0 = Math.round(op.y + (op.y2 - op.y) * k / n) - Math.floor(width / 2);
				for (let y = Math.max(0, y0); y < Math.min(h, y0 + width); y++) for (let x = Math.max(0, x0); x < Math.min(w, x0 + width); x++) write(x, y, color);
			}
		} else if (op.type === "replace" || op.type === "flood") {
			if (op.type === "flood") checkBounds(target, op.x, op.y);
			const from = op.type === "replace" ? rgbaOf(op.from) : read(op.x, op.y);
			const to = rgbaOf(op.type === "replace" ? op.to : op.color);
			const matches = (x, y) => read(x, y).every((v, i) => Math.abs(v - from[i]) <= (op.tolerance ?? 0));
			if (op.type === "replace") eachPixel(target, (x, y) => {
				if (matches(x, y)) write(x, y, to);
			});
			else {
				const seen = new Uint8Array(w * h), stack = [op.x + op.y * w];
				while (stack.length) {
					const i = stack.pop(), x = i % w, y = Math.floor(i / w);
					if (seen[i]) continue;
					seen[i] = 1;
					if (!matches(x, y)) continue;
					write(x, y, to);
					for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
						if (dx && dy && !op.diagonal) continue;
						const k = i + dx + dy * w;
						if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && !seen[k]) stack.push(k);
					}
				}
			}
		} else {
			const src = op.type === "copy" ? source(op.source) : target;
			if (src.width !== w || src.height !== h) invalid("Copy requires equal pixel dimensions.");
			if (op.type === "transform" && ["rotate_90", "rotate_270"].includes(op.operation) && w !== h) invalid("Quarter-turns require a square region.");
			const before = new Uint8ClampedArray(w * h * 4);
			eachPixel(src, (x, y) => before.set(src.read(x, y), 4 * (x + y * w)));
			eachPixel(target, (x, y) => {
				let u = x, v = y;
				if (op.type === "copy") {
					if (op.flip_x) u = w - 1 - x;
					if (op.flip_y) v = h - 1 - y;
				} else switch (op.operation) {
					case "flip_x":
						u = w - 1 - x;
						break;
					case "flip_y":
						v = h - 1 - y;
						break;
					case "rotate_90":
						u = y;
						v = h - 1 - x;
						break;
					case "rotate_180":
						u = w - 1 - x;
						v = h - 1 - y;
						break;
					case "rotate_270":
						u = w - 1 - y;
						v = x;
				}
				const i = 4 * (u + v * w);
				write(x, y, [
					before[i],
					before[i + 1],
					before[i + 2],
					before[i + 3]
				]);
			});
		}
	}
	function inspectBitmap(args, palette) {
		const texture = targetTexture(args);
		const image = imageOf(texture);
		const revision = revisionFromPixels(image.data, image.width, image.height);
		const a = area(texture, image, args, args.frame);
		const meta = {
			name: texture.name,
			uuid: texture.uuid,
			revision,
			width: a.width,
			height: a.height
		};
		if (palette) {
			const colors = new Map();
			let transparent = 0;
			eachPixel(a, (x, y) => {
				const rgba = a.read(x, y);
				if (!rgba[3]) {
					transparent++;
					return;
				}
				const hex = toHex(rgba);
				colors.set(hex, (colors.get(hex) ?? 0) + 1);
			});
			return {
				...meta,
				transparent,
				unique_colors: colors.size,
				colors: [...colors].sort((a, b) => b[1] - a[1]).slice(0, args.max_colors ?? 32).map(([color, count]) => ({
					color,
					count
				}))
			};
		}
		if (args.output === "revision") return meta;
		if (args.output === "pixels") {
			if (a.width * a.height > 65536) invalid("Pixel response exceeds 65536 samples. Read a smaller rect.");
			const rows = Array.from({ length: a.height }, (_, y) => Array.from({ length: a.width }, (_, x) => toHex(a.read(x, y))));
			return {
				...meta,
				rows
			};
		}
		const max = args.max_edge ?? 512;
		if (!args.face && !args.rect && args.frame === void 0) return {
			...meta,
			data_url: texture.toDataURL(max)
		};
		const canvas = document.createElement("canvas");
		const scale = Math.min(1, max / Math.max(a.width, a.height));
		canvas.width = Math.max(1, Math.round(a.width * scale));
		canvas.height = Math.max(1, Math.round(a.height * scale));
		const ctx = canvas.getContext("2d");
		const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
		for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) setPixel(pixels, x, y, a.read(Math.floor(x / scale), Math.floor(y / scale)));
		ctx.putImageData(pixels, 0, 0);
		return {
			...meta,
			data_url: canvas.toDataURL("image/png")
		};
	}
	function writable(tex) {
		if (tex.raw.layers_enabled) invalid("Layered bitmaps require an explicit layer selection. This tool edits flat atlases only.");
	}
	function editBitmap(args) {
		const tex = targetTexture(args);
		writable(tex);
		assertRevision(tex, args.expected_revision);
		const image = imageOf(tex);
		for (const edit of args.edits) {
			const a = area(tex, image, edit, args.frame);
			for (const op of edit.ops) draw(a, op, (face) => area(tex, image, { face }, args.frame));
		}
		return withUndo({
			textures: [tex.raw],
			bitmap: true
		}, "Edit texture", () => {
			tex.edit((ctx) => ctx.putImageData(image, 0, 0), "Edit texture");
			refreshCanvas();
			return {
				texture: tex.uuid,
				edits: args.edits.length,
				revision: revisionOf(tex)
			};
		});
	}
	function resize(args) {
		const t = textureOrThrow(args.texture);
		writable(t);
		const scale = args.rescale_uvs === true;
		const sx = args.width / t.width, sy = args.height / t.height;
		if (scale && (Format.per_texture_uv_size || Cube.all.some((c) => c.box_uv) || Texture.all.length !== 1)) invalid("Rescaling UVs requires a single atlas with shared face UVs.");
		const w = Project.texture_width * sx, h = Project.texture_height * sy;
		if (scale && (!Number.isInteger(w) || !Number.isInteger(h))) invalid("Scaled UV canvas would have fractional dimensions.");
		const before = document.createElement("canvas");
		before.width = t.width;
		before.height = t.height;
		t.read((_, canvas) => before.getContext("2d").drawImage(canvas, 0, 0));
		return withUndo({
			textures: [t.raw],
			bitmap: true,
			elements: scale ? [...Cube.all] : [],
			uv_mode: scale
		}, "Resize bitmap", () => {
			t.edit((ctx, canvas) => {
				t.raw.width = canvas.width = args.width;
				t.raw.height = canvas.height = args.height;
				ctx.imageSmoothingEnabled = false;
				ctx.drawImage(before, 0, 0, args.width, args.height);
			}, "Resize bitmap");
			if (scale) {
				for (const cube of Cube.all) for (const f of Object.values(cube.faces)) f.uv = [
					f.uv[0] * sx,
					f.uv[1] * sy,
					f.uv[2] * sx,
					f.uv[3] * sy
				];
				Project.texture_width = w;
				Project.texture_height = h;
			}
			refreshCanvas();
			return {
				uuid: t.uuid,
				size: [t.raw.width, t.raw.height],
				uv_scale: scale ? [sx, sy] : null,
				revision: revisionOf(t)
			};
		});
	}
	const paintTools = {
		ensure_texture: (args) => {
			if (args.fill) rgbaOf(args.fill);
			return internal.ensure_texture(args);
		},
		assign_texture: internal.assign_texture,
		resize_texture: resize,
		get_texture: (args) => inspectBitmap(args, false),
		analyze_texture: (args) => inspectBitmap(args, true),
		edit_texture: editBitmap,
		texture_png: (args) => {
			if (args.action === "export") return internal.export_texture_png(args);
			if (args.texture) writable(textureOrThrow(args.texture));
			return internal.import_texture_png(args);
		}
	};
	//#endregion
	//#region src/tools/views.ts
	async function loadImage(dataUrl) {
		return new Promise((resolve, reject) => {
			const image = new Image();
			image.onload = () => resolve(image);
			image.onerror = () => reject(new CommandError("E_BLOCKBENCH_ERROR", "Cannot decode captured image."));
			image.src = dataUrl;
		});
	}
	async function silhouetteOf(dataUrl, alphaThreshold = 8, luminanceThreshold = 245) {
		const image = await loadImage(dataUrl);
		const canvas = document.createElement("canvas");
		canvas.width = image.naturalWidth || 64;
		canvas.height = image.naturalHeight || 64;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context for silhouette analysis.");
		ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
		return {
			...silhouetteFromRgba(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, alphaThreshold, luminanceThreshold),
			dataUrl
		};
	}
	function displaySlot(slot, max) {
		const bb = globalThis;
		const display = bb.DisplayMode;
		const modes = bb.Modes;
		if (!Format.display_mode || !display?.load || !modes?.options?.display?.select) throw new CommandError("E_UNSUPPORTED_FORMAT", "Display settings are unavailable in this format.");
		const previous = modes.selected;
		const oldSlot = display.display_slot;
		const tab = Project;
		const active = Boolean(modes.display);
		if (active && slot === oldSlot) return captureView("display", max);
		if (!active && !modes.edit) throw new CommandError("E_INVALID_PARAM", "Temporary display previews require Edit or Display mode.");
		if (bb.Preview.split_screen?.enabled || bb.Undo.current_save) throw new CommandError("E_INVALID_PARAM", "Finish the current edit and use a single viewport for a temporary display preview.");
		const before = bb.Preview.selected;
		const camera = before.camera.position.clone(), target = before.controls.target.clone(), zoom = before.camera.zoom;
		const selected = [...bb.Outliner.selected ?? []], groups = [...bb.Group.multi_selected ?? []];
		const existing = new Set(Object.keys(tab.display_settings));
		const oldTool = bb.Toolbox?.selected;
		try {
			if (!active) modes.options.display.select();
			display.load(slot);
			return captureView("display", max);
		} finally {
			if (active) display.load(oldSlot);
			else {
				previous.select();
				display.display_slot = oldSlot;
				if (oldTool && oldTool !== bb.Toolbox?.selected) oldTool.select();
				for (const e of selected) e.markAsSelected?.();
				for (const g of groups) g.multiSelect?.();
				bb.updateSelection?.();
			}
			before.camera.position.copy(camera);
			before.controls.target.copy(target);
			before.camera.zoom = zoom;
			before.camera.updateProjectionMatrix();
			before.controls.update();
			for (const key of [slot, oldSlot]) if (!existing.has(key)) delete tab.display_settings[key];
		}
	}
	const viewTools = {
		capture_views: async (args) => {
			requireProject();
			const tab = Project;
			const mode = args.mode ?? (args.slot ? "display" : args.views ? "orthographic" : "viewport");
			if (args.slot && mode !== "display") throw new CommandError("E_INVALID_PARAM", "slot requires display mode.");
			if (["viewport", "display"].includes(mode) && args.views) throw new CommandError("E_INVALID_PARAM", "Named views use a framed camera. Omit views for the current viewport.");
			const views = args.views ?? (mode === "orthographic" ? [
				"iso",
				"north",
				"east",
				"south"
			] : [mode === "display" ? "display" : "viewport"]);
			const max = args.max_edge ?? DEFAULTS.screenshotMaxEdge, out = [];
			for (const view of views) {
				if (Project !== tab) throw new CommandError("E_INVALID_PARAM", "Project changed during capture.");
				const raw = await (args.slot ? displaySlot(args.slot, max) : captureView(view, max, mode));
				const shot = await compressImage(raw, args.format ?? DEFAULTS.screenshotFormat, (args.quality ?? DEFAULTS.screenshotQuality) / 100, max);
				let silhouette;
				if (args.silhouette) {
					const data = await silhouetteOf(raw.dataUrl);
					const pixels = data.mask.reduce((sum, v) => sum + v, 0);
					silhouette = {
						bounds: silhouetteBounds(data),
						foreground_pixels: pixels,
						source_width: data.width,
						source_height: data.height,
						coverage: pixels / (data.width * data.height)
					};
				}
				out.push({
					view,
					width: shot.width,
					height: shot.height,
					mime: shot.dataUrl.split(";")[0].slice(5),
					data_url: shot.dataUrl,
					silhouette
				});
			}
			return {
				project_id: tab.uuid,
				mode,
				slot: args.slot,
				views: out
			};
		},
		set_camera_angle: (args) => {
			requireProject();
			const preview = Preview.selected;
			if (!preview) throw new CommandError("E_NOT_FOUND", "No selected preview.");
			if (args.preset) {
				if (args.position || args.target) throw new CommandError("E_INVALID_PARAM", "Choose a preset or explicit coordinates.");
				const frame = framing(args.preset);
				preview.loadAnglePreset(frame.preset);
				const cam = preview.camOrtho;
				cam.zoom = Math.min(cam.right - cam.left, cam.top - cam.bottom) / frame.span;
				cam.updateProjectionMatrix();
			} else {
				if (!args.position) throw new CommandError("E_INVALID_PARAM", "Missing camera position.");
				preview.camera.position.fromArray(args.position);
				preview.controls.target.fromArray(args.target ?? [
					0,
					0,
					0
				]);
			}
			preview.controls.update();
			preview.render();
			return {
				preview: preview.id,
				position: preview.camera.position.toArray(),
				target: preview.controls.target.toArray()
			};
		}
	};
	async function compressImage(source, format, quality, maxEdge) {
		if (Math.max(source.width, source.height) <= maxEdge && format === "png" && source.dataUrl.startsWith("data:image/png")) return source;
		const image = await loadImage(source.dataUrl);
		const canvas = document.createElement("canvas");
		const width = image.naturalWidth || source.width;
		const height = image.naturalHeight || source.height;
		const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
		canvas.width = Math.max(1, Math.round(width * scale));
		canvas.height = Math.max(1, Math.round(height * scale));
		const ctx = canvas.getContext("2d");
		if (!ctx) return source;
		ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
		return {
			dataUrl: format === "jpeg" ? canvas.toDataURL("image/jpeg", quality) : canvas.toDataURL("image/png"),
			width: canvas.width,
			height: canvas.height
		};
	}
	//#endregion
	//#region src/tools/reference.ts
	async function decode(dataUrl) {
		return new Promise((resolve, reject) => {
			const image = new Image();
			image.onload = () => resolve({
				width: image.naturalWidth,
				height: image.naturalHeight
			});
			image.onerror = () => reject(new CommandError("E_INVALID_PARAM", "Cannot decode the reference image."));
			image.src = dataUrl;
		});
	}
	function base64Of(bytes) {
		let binary = "";
		for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + 32768)));
		return btoa(binary);
	}
	function pick(reference) {
		if (!session.references.length) return void 0;
		if (!reference) return session.references[session.references.length - 1];
		return session.references.find((r) => r.id === reference) ?? session.references.find((r) => r.name === reference) ?? session.references[Number(reference)];
	}
	function compositeDataUrl(referenceMask, modelMask, size) {
		const scale = 4;
		const canvas = document.createElement("canvas");
		canvas.width = size * scale * 3 + 16;
		canvas.height = size * scale;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context for the composite.");
		ctx.fillStyle = "#101318";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		const draw = (mask, offset, color) => {
			ctx.fillStyle = color;
			for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (mask[y * size + x]) ctx.fillRect(offset + x * scale, y * scale, scale, scale);
		};
		draw(referenceMask, 0, "#4b5563");
		draw(modelMask, size * scale + 8, "#4b5563");
		const overlayOffset = size * scale * 2 + 16;
		for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
			const inRef = referenceMask[y * size + x] === 1;
			const inModel = modelMask[y * size + x] === 1;
			if (!inRef && !inModel) continue;
			ctx.fillStyle = inRef && inModel ? "#f8fafc" : inRef ? "#ef4444" : "#3b82f6";
			ctx.fillRect(overlayOffset + x * scale, y * scale, scale, scale);
		}
		return canvas.toDataURL("image/png");
	}
	const actions = {
		load_reference: async (args) => {
			let dataUrl = args?.data_url;
			let source = "data_url";
			if (!dataUrl && args?.path) {
				dataUrl = `data:image/png;base64,${base64Of(readScopedFile(args.path))}`;
				source = args.path;
			}
			if (!dataUrl) throw new CommandError("E_INVALID_PARAM", "Pass either path (inside the approved directory) or data_url ('data:image/png;base64,...').");
			if (!/^data:image\/(png|jpeg|webp);base64,/i.test(dataUrl)) throw new CommandError("E_INVALID_PARAM", "Expected embedded PNG, JPEG or WebP.");
			const size = await decode(dataUrl);
			session.referenceSeq += 1;
			const reference = {
				id: `ref-${session.referenceSeq}`,
				name: args?.name ?? `reference_${session.referenceSeq}`,
				data_url: dataUrl,
				width: size.width,
				height: size.height,
				source,
				addedAt: Date.now()
			};
			session.references.push(reference);
			return {
				ok: true,
				id: reference.id,
				name: reference.name,
				width: reference.width,
				height: reference.height,
				source
			};
		},
		list_references: () => ({
			count: session.references.length,
			references: session.references.map((r) => ({
				id: r.id,
				name: r.name,
				width: r.width,
				height: r.height,
				source: r.source,
				added_at: r.addedAt
			}))
		}),
		get_reference: (args) => {
			const wanted = args?.id ?? args?.name;
			const list = wanted ? [pick(wanted)].filter(Boolean) : session.references;
			if (!list.length) throw new CommandError("E_NOT_FOUND", "Reference not found.");
			return {
				count: list.length,
				references: list.map((reference) => ({
					id: reference.id,
					name: reference.name,
					width: reference.width,
					height: reference.height,
					data_url: reference.data_url
				}))
			};
		},
		clear_references: () => {
			const count = session.references.length;
			session.references = [];
			return {
				ok: true,
				cleared: count
			};
		},
		compare_reference: async (args) => {
			requireProject();
			const reference = pick(args?.reference);
			if (!reference) throw new CommandError("E_NOT_FOUND", "Reference not found.");
			const view = args?.view ?? "north";
			const result = compareSilhouettes(await silhouetteOf((await captureView(view, 512)).dataUrl, args?.alpha_threshold), await silhouetteOf(reference.data_url, args?.alpha_threshold), 64);
			const composite = compositeDataUrl(result.reference_mask, result.model_mask, result.grid_size);
			const { model_mask, reference_mask, ...summary } = result;
			return {
				...summary,
				reference: reference.name,
				view,
				reference_size: [reference.width, reference.height],
				composite_data_url: composite,
				composite_legend: "left = reference, middle = your model, right = overlay (white match, red missing mass, blue extra mass)"
			};
		}
	};
	const referenceTools = { reference_images: (args) => {
		const key = ["list", "clear"].includes(args.action) ? args.action + "_references" : args.action + "_reference";
		return actions[key]({
			...args,
			reference: args.id ?? args.name
		});
	} };
	//#endregion
	//#region src/dispatch.ts
	const handlers = {
		...statusTools,
		...projectTools,
		...geometryTools,
		...paintTools,
		...uvTools,
		...qualityTools,
		...viewTools,
		...referenceTools
	};
	function coerceArguments(value) {
		if (typeof value !== "string") return value;
		try {
			return JSON.parse(value);
		} catch {
			return value;
		}
	}
	let queue = Promise.resolve();
	function runTool(name, rawArgs) {
		const task = queue.then(() => execute(name, rawArgs));
		queue = task.then(() => {}, () => {});
		return task;
	}
	async function execute(name, rawArgs) {
		const spec = Object.hasOwn(TOOL_SPECS, name) && TOOL_SPECS[name];
		if (!spec) {
			const error = toErrorPayload(new CommandError("E_UNSUPPORTED_COMMAND", `Unknown tool: ${name}. Call tools/list for the supported set.`));
			return {
				ok: false,
				summary: error.message,
				error
			};
		}
		const handler = handlers[name];
		if (!handler) {
			const error = toErrorPayload(new CommandError("E_UNSUPPORTED_COMMAND", `Tool "${name}" has no implementation.`));
			return {
				ok: false,
				summary: error.message,
				error
			};
		}
		const coerced = coerceArguments(rawArgs ?? {});
		const parsed = spec.params.safeParse(coerced);
		if (!parsed.success) {
			const error = toErrorPayload(new CommandError("E_INVALID_PARAM", `Invalid parameters for ${name} — ${parsed.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ")}`, parsed.error.flatten()));
			return {
				ok: false,
				summary: error.message,
				error
			};
		}
		try {
			const { project_id } = parsed.data;
			if (project_id && ![
				"switch_project",
				"get_project_summary",
				"get_elements"
			].includes(name) && project_id !== Project?.uuid) throw new CommandError("E_INVALID_PARAM", "Active project changed. Compare project_id against list_projects.", {
				expected: project_id,
				active: Project?.uuid ?? null
			});
			const result = await handler(parsed.data);
			return {
				ok: true,
				summary: `OK: ${name}`,
				result: result ?? null
			};
		} catch (err) {
			const error = toErrorPayload(err);
			return {
				ok: false,
				summary: error.message,
				error
			};
		}
	}
	function registeredToolNames() {
		return Object.keys(TOOL_SPECS).filter((name) => Boolean(handlers[name]));
	}
	//#endregion
	//#region src/rpc.ts
	function text(value) {
		return typeof value === "string" ? value : JSON.stringify(value) ?? "(undefined)";
	}
	function attachImages(result) {
		const images = [];
		const strip = (value, key) => {
			if (typeof value === "string") {
				if ((key === "data_url" || key === "composite_data_url") && value.startsWith("data:image/")) {
					const match = /^data:([^;]+);base64,(.+)$/.exec(value);
					if (match) images.push({
						type: "image",
						data: match[2],
						mimeType: match[1]
					});
					return `[image:${key ?? "image"}]`;
				}
				return value;
			}
			if (Array.isArray(value)) return value.map((item) => strip(item));
			if (value && typeof value === "object") {
				const out = {};
				for (const [k, item] of Object.entries(value)) out[k] = strip(item, k);
				return out;
			}
			return value;
		};
		return {
			payload: strip(result),
			images
		};
	}
	function resourcesList() {
		return { resources: [{
			uri: "luzzi-blockbench-mcp://activity",
			name: "activity-log",
			title: "Recent MCP activity",
			description: "Ring buffer of the last tool calls, with timing and failures.",
			mimeType: "application/json"
		}] };
	}
	function readResource(uri) {
		if (uri === "luzzi-blockbench-mcp://activity") return { contents: [{
			uri,
			mimeType: "application/json",
			text: JSON.stringify({
				activity: session.activity.slice(-100),
				scoped_directory: session.scopedDirectory,
				references: session.references.length
			}, null, 2)
		}] };
		return null;
	}
	async function handleMcp(message) {
		if (Array.isArray(message)) {
			const responses = [];
			for (const item of message) {
				const single = await handleOne(item);
				if (single.body) responses.push(JSON.parse(single.body));
			}
			return {
				status: 200,
				body: JSON.stringify(responses)
			};
		}
		return handleOne(message);
	}
	async function handleOne(message) {
		if (!message || typeof message !== "object") return {
			status: 400,
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: null,
				error: {
					code: -32700,
					message: "Parse error"
				}
			})
		};
		const msg = message;
		const hasId = Object.prototype.hasOwnProperty.call(msg, "id");
		const id = hasId ? msg.id : null;
		const method = msg.method;
		if (!method) return {
			status: 400,
			body: JSON.stringify({
				jsonrpc: "2.0",
				id,
				error: {
					code: -32600,
					message: "Invalid Request"
				}
			})
		};
		if (!hasId && method.startsWith("notifications/")) return { status: 202 };
		const ok = (result) => ({
			status: 200,
			body: JSON.stringify({
				jsonrpc: "2.0",
				id,
				result
			})
		});
		switch (method) {
			case "initialize": return {
				status: 200,
				sessionId: `bbmcp-${Date.now().toString(36)}`,
				body: JSON.stringify({
					jsonrpc: "2.0",
					id,
					result: {
						protocolVersion: msg.params?.protocolVersion ?? "2024-11-05",
						capabilities: {
							tools: {},
							resources: {}
						},
						serverInfo: {
							name: PROTOCOL_NAME,
							version: PLUGIN_VERSION
						}
					}
				})
			};
			case "ping": return ok({});
			case "tools/list": return ok({ tools: listToolsPayload() });
			case "tools/call": {
				const name = msg.params?.name ?? "";
				const started = Date.now();
				const envelope = await runTool(name, msg.params?.arguments);
				const { payload, images } = name === "get_model_json" ? {
					payload: envelope.result,
					images: []
				} : attachImages(envelope.result);
				const content = [{
					type: "text",
					text: text({
						ok: envelope.ok,
						summary: envelope.summary,
						...envelope.ok ? { result: payload } : { error: envelope.error }
					})
				}, ...images];
				logActivity({
					at: started,
					tool: name,
					ok: envelope.ok,
					ms: Date.now() - started
				});
				return ok({
					content,
					isError: !envelope.ok
				});
			}
			case "resources/list": return ok(resourcesList());
			case "resources/read": {
				const resource = readResource(String(msg.params?.uri ?? ""));
				if (!resource) return {
					status: 200,
					body: JSON.stringify({
						jsonrpc: "2.0",
						id,
						error: {
							code: -32602,
							message: `Unknown resource: ${msg.params?.uri}`
						}
					})
				};
				return ok(resource);
			}
			case "prompts/list": return ok({ prompts: [] });
			default: return {
				status: 200,
				body: JSON.stringify({
					jsonrpc: "2.0",
					id,
					error: {
						code: -32601,
						message: `Method not found: ${method}`
					}
				})
			};
		}
	}
	//#endregion
	//#region src/http.ts
	const MAX_BODY = 8388608;
	const LOOPBACK_HOSTS = new Set([
		"127.0.0.1",
		"localhost",
		"::1",
		"[::1]"
	]);
	function statusText(status) {
		return {
			200: "OK",
			202: "Accepted",
			204: "No Content",
			400: "Bad Request",
			401: "Unauthorized",
			403: "Forbidden",
			404: "Not Found",
			405: "Method Not Allowed",
			411: "Length Required",
			503: "Service Unavailable",
			413: "Payload Too Large",
			415: "Unsupported Media Type",
			500: "Internal Server Error"
		}[status] ?? "Error";
	}
	const BUSY_TIMEOUT_MS = 12e4;
	function respond(socket, status, body, extraHeaders = {}) {
		const tagged = socket;
		if (tagged.__bbmcpReplied) return;
		tagged.__bbmcpReplied = true;
		const payload = body ?? "";
		const headers = [`HTTP/1.1 ${status} ${statusText(status)}`, "Connection: close"];
		for (const [key, value] of Object.entries(extraHeaders)) headers.push(`${key}: ${value}`);
		if (body !== void 0) {
			headers.push("Content-Type: application/json; charset=utf-8");
			headers.push(`Content-Length: ${new TextEncoder().encode(payload).length}`);
		} else headers.push("Content-Length: 0");
		const response = headers.join("\r\n") + "\r\n\r\n" + payload;
		if (socket.end) socket.end(response);
		else {
			socket.write(response);
			socket.destroy();
		}
	}
	function authorized(headers, secret) {
		const value = headers.authorization ?? "";
		if (value.toLowerCase().startsWith("bearer ")) return value.slice(7).trim() === secret;
		return headers["x-mcp-secret"] === secret;
	}
	function startHttpServer(config) {
		const net = requireNodeModule("net");
		if (!net?.createServer) throw new Error("Network access (net module) was denied. Allow it for this plugin, then Start MCP Server.");
		let listening = false;
		let requests = 0;
		const handle = {
			port: config.port,
			requests: 0,
			running: () => listening,
			stop: () => {
				listening = false;
				try {
					server?.close?.();
				} catch {}
			}
		};
		const onRequest = async (method, path, headers, body, socket) => {
			requests += 1;
			handle.requests = requests;
			const route = path.split("?")[0];
			if (headers.origin !== void 0) {
				respond(socket, 403, JSON.stringify({ error: "Browser requests are not accepted (Origin header present)." }));
				return;
			}
			const host = String(headers.host ?? "").toLowerCase().replace(/:\d+$/, "");
			if (host && !LOOPBACK_HOSTS.has(host)) {
				respond(socket, 403, JSON.stringify({ error: "Host must be 127.0.0.1 or localhost." }));
				return;
			}
			if (route === "/health") {
				respond(socket, 200, JSON.stringify({
					ok: true,
					server: PROTOCOL_NAME,
					version: PLUGIN_VERSION,
					mcp: `http://127.0.0.1:${config.port}/mcp`,
					auth: "Bearer token required (Settings ▸ General ▸ MCP Access Token)"
				}));
				return;
			}
			if (route !== "/mcp") {
				respond(socket, 404, JSON.stringify({ error: `Unknown route: ${route}. Use POST /mcp.` }));
				return;
			}
			if (method === "OPTIONS") {
				respond(socket, 204);
				return;
			}
			if (method === "DELETE") {
				respond(socket, 200, JSON.stringify({ ok: true }));
				return;
			}
			if (method !== "POST") {
				respond(socket, 405, JSON.stringify({ error: "Use POST /mcp (Streamable HTTP JSON). SSE streaming is not required." }));
				return;
			}
			if (!authorized(headers, config.secret)) {
				respond(socket, 401, JSON.stringify({ error: "Unauthorized: send 'Authorization: Bearer <token>'. Copy the token from Blockbench ▸ Settings ▸ General ▸ MCP Access Token." }));
				return;
			}
			if (!/^application\/json\s*(;|$)/i.test(headers["content-type"] ?? "")) {
				respond(socket, 415, JSON.stringify({ error: "Content-Type must be application/json." }));
				return;
			}
			let parsed;
			try {
				parsed = JSON.parse(body || "{}");
			} catch {
				respond(socket, 400, JSON.stringify({
					jsonrpc: "2.0",
					id: null,
					error: {
						code: -32700,
						message: "Parse error"
					}
				}));
				return;
			}
			try {
				const result = await handleMcp(parsed);
				const extra = {};
				if (result.sessionId) extra["Mcp-Session-Id"] = result.sessionId;
				respond(socket, result.status, result.body, extra);
			} catch (err) {
				respond(socket, 500, JSON.stringify({
					jsonrpc: "2.0",
					id: null,
					error: {
						code: -32603,
						message: err instanceof Error ? err.message : String(err)
					}
				}));
			}
		};
		const server = net.createServer((socket) => {
			let buffer = new Uint8Array(0);
			let headerEnd = -1;
			let method = "GET";
			let path = "/";
			let contentLength = 0;
			let received = 0, complete = false;
			const headers = {};
			socket.on("data", (chunk) => {
				if (complete) return;
				const bytes = chunk instanceof Uint8Array ? chunk : new TextEncoder().encode(String(chunk));
				if (received + bytes.length > 8396800) {
					complete = true;
					return respond(socket, 413, JSON.stringify({ error: "Request body over 8 MiB." }));
				}
				if (buffer.byteLength < received + bytes.length) {
					const next = new Uint8Array(Math.min(8396800, Math.max(received + bytes.length, buffer.length * 2, 8192)));
					next.set(buffer);
					buffer = next;
				}
				buffer.set(bytes, received);
				received += bytes.length;
				if (headerEnd === -1) {
					const text = new TextDecoder().decode(buffer.subarray(0, Math.min(received, 8192)));
					const index = text.indexOf("\r\n\r\n");
					if (index === -1) {
						if (received < 8192) return;
						complete = true;
						return respond(socket, 400, JSON.stringify({ error: "Headers too large." }));
					}
					headerEnd = new TextEncoder().encode(text.slice(0, index)).length + 4;
					const lines = text.slice(0, index).split("\r\n");
					const [first = "GET / HTTP/1.1"] = lines;
					const parts = first.split(" ");
					method = parts[0] ?? "GET";
					path = parts[1] ?? "/";
					for (const line of lines.slice(1)) {
						const colon = line.indexOf(":");
						if (colon <= 0) continue;
						const key = line.slice(0, colon).trim().toLowerCase();
						const value = line.slice(colon + 1).trim();
						headers[key] = value;
						if (key === "content-length") contentLength = Number(value) || 0;
					}
				}
				if (!Number.isSafeInteger(contentLength) || contentLength < 0 || contentLength > MAX_BODY) {
					complete = true;
					return respond(socket, 413, JSON.stringify({ error: "Invalid body length or over 8 MiB." }));
				}
				if (/chunked/i.test(headers["transfer-encoding"] ?? "")) {
					respond(socket, 411, JSON.stringify({ error: "Chunked request bodies are not supported. Send Content-Length with the JSON body." }));
					return;
				}
				if (received < headerEnd + contentLength) return;
				complete = true;
				const body = new TextDecoder().decode(buffer.subarray(headerEnd, headerEnd + contentLength));
				buffer = new Uint8Array(0);
				const busyTimer = setTimeout(() => {
					respond(socket, 503, JSON.stringify({ error: `Blockbench did not answer within ${BUSY_TIMEOUT_MS / 1e3}s. It is probably showing a modal dialog (network permission, file dialog, unsaved-changes prompt) that blocks the renderer thread. Dismiss it in Blockbench and retry.` }));
				}, BUSY_TIMEOUT_MS);
				onRequest(method, path, headers, body, socket).catch(() => {
					respond(socket, 500, JSON.stringify({ error: "Internal error" }));
				}).finally(() => clearTimeout(busyTimer));
			});
			socket.on("error", () => {
				try {
					socket.destroy();
				} catch {}
			});
			socket.setTimeout(3e5, () => socket.destroy());
		});
		server.on("error", (err) => {
			listening = false;
			toast(`MCP server error: ${err?.message ?? "unknown"}`, 5e3);
		});
		server.listen(config.port, "127.0.0.1", () => {
			listening = true;
			toast(`Luzzi Blockbench MCP ready → http://127.0.0.1:${config.port}/mcp`, 4e3);
		});
		return handle;
	}
	//#endregion
	//#region src/meta.ts
	function captureMeta({ aspects, save }) {
		if (aspects?.luzzi_meta) save.luzzi_meta = {
			name: Project.name,
			geometry_name: Project.geometry_name
		};
	}
	function restoreMeta({ save }) {
		if (save?.luzzi_meta) {
			Project.name = save.luzzi_meta.name;
			Project.geometry_name = save.luzzi_meta.geometry_name;
		}
	}
	function registerMetaUndo() {
		Blockbench.on("create_undo_save", captureMeta);
		Blockbench.on("load_undo_save", restoreMeta);
	}
	function unregisterMetaUndo() {
		Blockbench.removeListener("create_undo_save", captureMeta);
		Blockbench.removeListener("load_undo_save", restoreMeta);
	}
	//#endregion
	//#region src/main.ts
	let server = null;
	let loadGeneration = 0;
	const menuActions = [];
	function startServer() {
		if (server?.running()) {
			toast(`MCP already running on port ${server.port}`, 2e3);
			return;
		}
		server?.stop();
		const config = readConfig();
		try {
			server = startHttpServer(config);
		} catch (err) {
			server = null;
			toast(`MCP start failed: ${err.message}`, 6e3);
		}
	}
	function stopServer() {
		server?.stop();
		server = null;
		toast("MCP server stopped", 2e3);
	}
	function clientConfigSnippet() {
		const config = readConfig();
		return JSON.stringify({
			url: `http://127.0.0.1:${config.port}/mcp`,
			headers: { Authorization: `Bearer ${config.secret}` }
		}, null, 2);
	}
	function statusReport() {
		const config = readConfig();
		const lines = [
			`Luzzi Blockbench MCP ${PLUGIN_VERSION}`,
			server?.running() ? `RUNNING  http://127.0.0.1:${server.port}/mcp` : "STOPPED",
			`Tools available: ${registeredToolNames().length}`,
			`Access token: ${config.secret}`,
			"",
			"Point your MCP client at:",
			clientConfigSnippet(),
			"",
			"stdio clients: run node gateway.mjs with BBMCP_TOKEN set to the token above."
		];
		try {
			if (typeof Dialog === "function") {
				new Dialog({
					id: "luzzi_bbmcp_status",
					title: "Luzzi Blockbench MCP status",
					lines
				}).show();
				return;
			}
		} catch {}
		toast("Status dialog unavailable. See Luzzi MCP settings.", 3e3);
	}
	function registerActions() {
		const actions = [
			{
				id: "luzzi_bbmcp_start",
				name: "Luzzi Start MCP Server",
				icon: "play_arrow",
				click: startServer
			},
			{
				id: "luzzi_bbmcp_stop",
				name: "Luzzi Stop MCP Server",
				icon: "stop",
				click: stopServer
			},
			{
				id: "luzzi_bbmcp_status",
				name: "Luzzi MCP Server Status / Token",
				icon: "info",
				click: statusReport
			}
		];
		for (const spec of actions) try {
			const action = new Action(spec.id, {
				name: spec.name,
				description: spec.name,
				icon: spec.icon,
				category: "tools",
				click: spec.click
			});
			menuActions.push(action);
			const menu = globalThis.MenuBar?.menus?.tools;
			if (menu?.addAction) menu.addAction(action);
			else globalThis.BarItems?.[spec.id] && (globalThis.BarItems[spec.id] = action);
		} catch {
			try {
				globalThis.BarItems?.[spec.id] === void 0 && (globalThis.BarItems[spec.id] = new Action(spec.id, {
					name: spec.name,
					icon: spec.icon,
					click: spec.click
				}));
			} catch {}
		}
	}
	Plugin.register("luzzi_blockbench_mcp", {
		title: "Luzzi Blockbench MCP",
		author: "Luzzi",
		description: "Local MCP access to projects, cubes, textures, UV measurements and native previews.",
		icon: "smart_toy",
		version: PLUGIN_VERSION,
		variant: "desktop",
		min_version: MIN_BLOCKBENCH_VERSION,
		onload() {
			loadGeneration += 1;
			const generation = loadGeneration;
			registerSettings();
			registerActions();
			registerMetaUndo();
			const config = readConfig();
			toast(`Luzzi Blockbench MCP ${PLUGIN_VERSION} loaded — ${registeredToolNames().length} tools`, 3e3);
			setTimeout(() => {
				if (generation !== loadGeneration) return;
				if (config.autostart) startServer();
				else toast("MCP not started. Use Tools ▸ Luzzi Start MCP Server.", 4e3);
			}, 150);
		},
		onunload() {
			loadGeneration += 1;
			stopServer();
			unregisterMetaUndo();
			for (const action of menuActions.splice(0)) action.delete?.();
			session.scopedDirectory = null;
			session.references.length = 0;
		},
		oninstall() {
			setTimeout(() => {
				statusReport();
				toast("MCP: allow network access when prompted, then Tools ▸ Luzzi Start MCP Server", 8e3);
			}, 500);
		}
	});
	//#endregion
	exports.clientConfigSnippet = clientConfigSnippet;
	return exports;
})({});
