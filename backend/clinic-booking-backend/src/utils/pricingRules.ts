interface UserPayload {
  gender: string;
  dob: string;
}

export const isBirthdayToday = (dob: string): boolean => {
  const today = new Date();
  const birth = new Date(dob);

  return (
    today.getDate() === birth.getDate() &&
    today.getMonth() === birth.getMonth()
  );
};

export const qualifiesForR1 = (
  user: UserPayload,
  basePrice: number
): boolean => {
  if (basePrice > 1000) return true;

  if (user.gender === "female" && isBirthdayToday(user.dob)) {
    return true;
  }

  return false;
};
