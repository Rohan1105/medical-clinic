import { dynamoDb } from "../models/dynamo";
import { getISTDate } from "./isDate";

const TABLE = process.env.QUOTA_TABLE!;
const LIMIT = 1;

export const checkAndIncrementQuota = async (): Promise<boolean> => {
  const date = getISTDate();

  try {
    await dynamoDb.update({
      TableName: TABLE,
      Key: { date },
      UpdateExpression: `
        SET #l = if_not_exists(#l, :limit)
        ADD r1Count :inc
      `,
      ConditionExpression: `
        attribute_not_exists(r1Count) OR r1Count < #l
      `,
      ExpressionAttributeNames: {
        "#l": "limit"
      },
      ExpressionAttributeValues: {
        ":inc": 1,
        ":limit": LIMIT
      }
    }).promise();

    return true;
  } catch {
    return false;
  }
};

export const rollbackQuota = async () => {
  const date = getISTDate();

  await dynamoDb.update({
    TableName: TABLE,
    Key: { date },
    UpdateExpression: `
      SET r1Count = if_not_exists(r1Count, :zero) - :one
    `,
    ConditionExpression: "r1Count > :zero",
    ExpressionAttributeValues: {
      ":one": 1,
      ":zero": 0
    }
  }).promise();
};
