import { Request, Response } from 'express';

const GREETING = 'Hello world!';

interface GreetingResponse {
    greeting: string;
}

/**
 * 获取问候语
 * GET /api/greeting
 */
export default async (req: Request, res: Response<GreetingResponse>): Promise<void> => {
    res.send({
        greeting: GREETING,
    });
};
