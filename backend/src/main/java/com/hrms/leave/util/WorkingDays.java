package com.hrms.leave.util;

import java.time.DayOfWeek;
import java.time.LocalDate;

/** Counts Monday-Friday days (weekends are not charged against leave quota). */
public final class WorkingDays {

    private WorkingDays() { }

    /** Inclusive on both ends. Returns 0 when to is before from. */
    public static int count(LocalDate from, LocalDate to) {
        int days = 0;
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            DayOfWeek w = d.getDayOfWeek();
            if (w != DayOfWeek.SATURDAY && w != DayOfWeek.SUNDAY) {
                days++;
            }
        }
        return days;
    }
}
