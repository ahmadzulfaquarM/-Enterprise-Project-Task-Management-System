import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = 500;
    let message = "Internal Server Error";
    let errors = [];

    // Known application errors
    if (err instanceof ApiError) {
        statusCode = err.statusCode;
        message = err.message;
        errors = err.errors;
    }

    // Malformed JSON request
    else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON request body";
    }

    // Request body exceeds configured limit
    else if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body is too large";
    }

    // Log unexpected server errors
    if (statusCode >= 500) {
        console.error(err);
    }

    const response = {
        success: false,
        message,
        errors
    };

    if (env.NODE_ENV === "development") {
        response.stack = err.stack;
    }

    return res.status(statusCode).json(response);
};

export default errorHandler;