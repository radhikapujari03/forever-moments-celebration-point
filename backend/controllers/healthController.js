import { getHealthPayload } from '../services/healthService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getHealthStatus = asyncHandler(async (_req, res) => {
  const health = getHealthPayload();
  const response = new ApiResponse(200, health, 'API is healthy');
  res.status(200).json(response);
});
