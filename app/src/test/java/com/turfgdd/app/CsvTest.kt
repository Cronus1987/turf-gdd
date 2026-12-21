package com.turfgdd.app

import com.turfgdd.app.report.Csv
import org.junit.Assert.assertEquals
import org.junit.Test

class CsvTest {
    @Test fun numbers() {
        assertEquals("2.5", Csv.n(2.50))
        assertEquals("1234.6", Csv.n(1234.567, 1))
        assertEquals("", Csv.n(null))
        assertEquals("3", Csv.n(3.0, 0))
        assertEquals("0.46", Csv.n(0.46, 3))
    }

    @Test fun quoting() {
        assertEquals("\uFEFFA,B\r\n\"x, y\",\"say \"\"hi\"\"\"\r\n1.5,\r\n", Csv.toCsv(listOf("A", "B"), listOf(listOf("x, y", "say \"hi\""), listOf("1.5", ""))))
    }
}
