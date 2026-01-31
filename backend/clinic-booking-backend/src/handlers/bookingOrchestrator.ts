import { APIGatewayProxyHandlerV2 } from "aws-lambda";
import { v4 as uuid } from "uuid";
import { dynamoDb } from "../models/dynamo";
import { pricingService } from "../utils/pricingService";
import { compensate } from "./compensationService";
import { log } from "../utils/logger";

const TABLE = process.env.BOOKING_TABLE!;

export const handler: APIGatewayProxyHandlerV2 = async (event) => {
  if (event.requestContext.http.method === "GET") {
    const requestId = event.pathParameters?.id!;
    const res = await dynamoDb.get({
      TableName: TABLE,
      Key: { requestId }
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify(res.Item)
    };
  }

  const payload = JSON.parse(event.body || "{}");
  const requestId = uuid();

  await dynamoDb.put({
    TableName: TABLE,
    Item: {
      requestId,
      payload,
      status: "IN_PROGRESS",
      stepsCompleted: [],
      quotaConsumed: false,
      createdAt: new Date().toISOString()
    }
  }).promise();

  log(requestId, "ORCHESTRATOR", "Booking started");

  try {
    await pricingService(requestId);
  } catch (err: any) {
    log(requestId, "ORCHESTRATOR", "Failure detected, triggering compensation");
    await compensate(requestId, err.message);
  }

  return {
    statusCode: 202,
    body: JSON.stringify({ requestId })
  };
};
