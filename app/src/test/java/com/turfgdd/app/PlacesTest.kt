package com.turfgdd.app

import com.turfgdd.app.data.Places
import org.junit.Assert.assertEquals
import org.junit.Test

class PlacesTest {
    @Test fun australianLabelsUseStateAbbreviations() {
        assertEquals("Dubbo, NSW", Places.label("Dubbo", "New South Wales", "Australia", "AU"))
        assertEquals("Canberra, ACT", Places.label("Canberra", "Australian Capital Territory", "Australia", "AU"))
    }
    @Test fun otherCountriesNameTheCountry() {
        assertEquals("Auckland, New Zealand", Places.label("Auckland", "Auckland", "New Zealand", "NZ"))
        assertEquals("Fresno, California, United States", Places.label("Fresno", "California", "United States", "US"))
    }
    @Test fun roundsToFourPlaces() {
        assertEquals(-32.2569, Places.round4(-32.256912), 0.0)
    }
}
