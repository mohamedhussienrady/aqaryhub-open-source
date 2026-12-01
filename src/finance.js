// Aqary Hub - Open Source Financial Utilities
// All monetary amounts are expressed in integer minor units.

function validateAmount(amount) {
    if (!Number.isSafeInteger(amount) || amount < 0) {
        throw new Error("Invalid monetary amount");
    }
}

export function calculateBalance(totalDues, totalPayments) {
    validateAmount(totalDues);
    validateAmount(totalPayments);

    return {
        outstanding: Math.max(0, totalDues - totalPayments),
        credit: Math.max(0, totalPayments - totalDues)
    };
}

export function allocatePayment(payment, dues) {
    validateAmount(payment);

    let remaining = payment;

    const allocations = dues.map(due => {
        validateAmount(due.amount);

        const paid = Math.min(remaining, due.amount);
        remaining -= paid;

        return {
            ...due,
            paid,
            outstanding: due.amount - paid
        };
    });

    return {
        allocations,
        remainingCredit: remaining
    };
}
