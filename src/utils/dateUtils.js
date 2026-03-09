export function formatDate(date) {
    const d = new Date(date);
    return d.toISOString().split('T')[0];
}

export function getToday() {
    return formatDate(new Date());
}

export function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

export function getMonthName(month) {
    const names = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return names[month];
}

export function getDayOfWeek(dateStr) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[new Date(dateStr).getDay()];
}

export function getRelativeDay(dateStr) {
    const today = getToday();
    if (dateStr === today) return 'Today';
    const yesterday = formatDate(new Date(Date.now() - 86400000));
    if (dateStr === yesterday) return 'Yesterday';
    return null;
}

export function getLast7Days() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push(formatDate(d));
    }
    return days;
}
