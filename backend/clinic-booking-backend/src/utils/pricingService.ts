import { dynamoDb } from "../models/dynamo";
import { SERVICE_PRICES } from "../utils/service";
import { qualifiesForR1 } from "../utils/pricingRules";
import { checkAndIncrementQuota } from "../utils/quota";
import { holidayService } from "./holiday";
import { log } from "../utils/logger";

const TABLE = process.env.BOOKING_TABLE!;

export const pricingService = async (requestId: string) => {
  const booking = await dynamoDb.get({
    TableName: TABLE,
    Key: { requestId }
  }).promise();

  if (!booking.Item) throw new Error("BOOKING_NOT_FOUND");

  const { payload } = booking.Item;
  const services: string[] = payload.services;

  let basePrice = 0;
  for (const s of services) {
    if (!SERVICE_PRICES[s]) {
      throw new Error("INVALID_SERVICE");
    }
    basePrice += SERVICE_PRICES[s];
  }

  let finalPrice = basePrice;
  let discounts: string[] = [];
  let quotaConsumed = false;

  const r1Eligible = qualifiesForR1(payload, basePrice);

  if (r1Eligible) {
    const allowed = await checkAndIncrementQuota();
    if (!allowed) {
      await dynamoDb.update({
        TableName: TABLE,
        Key: { requestId },
        UpdateExpression: "SET #s = :f, errorReason = :e",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: {
          ":f": "FAILED",
          ":e": "Daily discount quota reached. Please try again tomorrow."
        }
      }).promise();

      log(requestId, "QUOTA", "Quota exhausted");
      return;
    }

    quotaConsumed = true;
    finalPrice = Math.round(basePrice * 0.88);
    discounts.push("R1_12_PERCENT");
  }

  await dynamoDb.update({
    TableName: TABLE,
    Key: { requestId },
    UpdateExpression: `
      SET basePrice = :b,
          finalPrice = :f,
          discountsApplied = list_append(if_not_exists(discountsApplied, :e), :d),
          stepsCompleted = list_append(if_not_exists(stepsCompleted, :e), :s),
          quotaConsumed = :q
    `,
    ExpressionAttributeValues: {
      ":b": basePrice,
      ":f": finalPrice,
      ":d": discounts,
      ":s": ["PRICING_DONE"],
      ":q": quotaConsumed,
      ":e": []
    }
  }).promise();

  log(requestId, "PRICING", "Pricing completed");

  if (payload.name === "SimulatedFailure") {
    log(
      requestId,
      "PRICING",
      "Simulated downstream failure after quota commit"
    );
    throw new Error("DOWNSTREAM_SERVICE_FAILED");
  }

  await holidayService(requestId);
};