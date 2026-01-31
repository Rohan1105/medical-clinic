import { dynamoDb } from "../models/dynamo";
import { getISTDate } from "./isDate";

const TABLE = process.env.QUOTA_TABLE!;
const LIMIT = 100;

export const checkAndIncrementQuota = async (): Promise<boolean> => {
  const date = getISTDate();
  try {
    await dynamoDb.update({
      TableName: TABLE,
      Key: { date },
      UpdateExpression: "ADD r1Count :i SET #l=if_not_exists(#l,:l)",
      ConditionExpression: "attribute_not_exists(r1Count) OR r1Count < #l",
      ExpressionAttributeNames: { "#l": "limit" },
      ExpressionAttributeValues: {
        ":i": 1,
        ":l": LIMIT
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
    UpdateExpression: "ADD r1Count :d",
    ExpressionAttributeValues: { ":d": -1 }
  }).promise();
};
