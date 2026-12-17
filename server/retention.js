export async function anonymizeExpiredOrders(db, now = new Date()) {
  const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  return db.order.updateMany({
    where: {
      createdAt: { lt: cutoff },
      OR: [{ phone: { not: "" } }, { accessToken: { not: null } }],
    },
    data: { name: "Anonymisé", phone: "", accessToken: null, message: "" },
  });
}
