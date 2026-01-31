import { dynamoDb } from "../models/dynamo";
import { checkAndIncrementQuota } from "../utils/quota";
import { log } from "../utils/logger";

const TABLE = process.env.BOOKING_TABLE!;

export const compensate = async (requestId: string, reason: string) => {
  const booking = await dynamoDb.get({
    TableName: TABLE,
    Key: { requestId }
  }).promise();

  if (!booking.Item) return;

  if (booking.Item.quotaConsumed) {
    await checkAndIncrementQuota();
    log(requestId, "COMPENSATION", "Quota rolled back");
  }

  await dynamoDb.update({
    TableName: TABLE,
    Key: { requestId },
    UpdateExpression: "SET #s=:f, errorReason=:e",
    ExpressionAttributeNames: { "#s": "status" },
    ExpressionAttributeValues: {
      ":f": "FAILED",
      ":e": reason
    }
  }).promise();

  log(requestId, "COMPENSATION", "Booking marked FAILED");
};
