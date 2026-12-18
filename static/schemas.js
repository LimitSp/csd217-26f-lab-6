import { z } from 'zod';

export const refreshRateSchema = z.object({
    refreshRate: z.coerce
        .number({ error: 'Refresh rate must be a number' })
        .int({ error: 'Refresh rate must be a whole number' })
        .min(50, { error: 'Refresh rate must be at least 50 ms' })
        .max(5000, { error: 'Refresh rate must be at most 5000 ms' })
});
