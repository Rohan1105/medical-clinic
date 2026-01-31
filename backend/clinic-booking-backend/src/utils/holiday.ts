import { dynamoDb } from "../models/dynamo";
import { log } from "../utils/logger";

const TABLE = process.env.BOOKING_TABLE!;

export const holidayService = async (requestId: string) => {
  try {
    const booking = await dynamoDb.get({
      TableName: TABLE,
      Key: { requestId }
    }).promise();

    if (!booking.Item) throw new Error("BOOKING_NOT_FOUND");

    const isHoliday = Math.random() < 0.4;

    if (!isHoliday) {
      log(requestId, "HOLIDAY", "Not a holiday");
      await dynamoDb.update({
        TableName: TABLE,
        Key: { requestId },
        UpdateExpression: `
    SET 
      stepsCompleted = list_append(
        if_not_exists(stepsCompleted, :empty),
        :s
      )
  `,
        ExpressionAttributeValues: {
          ":s": ["HOLIDAY_CHECK_DONE"],
          ":empty": []
        }
      }).promise();

      log(requestId, "HOLIDAY_CHECK", "Holiday check completed");
      return;
    }

    const currentPrice = booking.Item.finalPrice;
    const finalPrice = Math.round(currentPrice * 0.97);

    await dynamoDb.update({
      TableName: TABLE,
      Key: { requestId },
      UpdateExpression: `
        SET finalPrice=:f,
            discountsApplied=list_append(discountsApplied,:d),
            stepsCompleted=list_append(stepsCompleted,:s)
      `,
      ExpressionAttributeValues: {
        ":f": finalPrice,
        ":d": ["R2_3_PERCENT"],
        ":s": ["HOLIDAY_CHECK_DONE"]
      }
    }).promise();

    log(requestId, "HOLIDAY", "Holiday discount applied");
  } catch (err) {
    log(requestId, "HOLIDAY", "Holiday API failed, continuing");
  }
};