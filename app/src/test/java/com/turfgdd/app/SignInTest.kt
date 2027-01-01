package com.turfgdd.app

import com.turfgdd.app.data.SignInProblems
import com.turfgdd.app.data.signInProblems
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

/** What the sign-in card says is missing. Same cases as web/test/signin.test.mjs. */
class SignInTest {
    @Test fun askForPassword() {
        assertEquals(SignInProblems(null, "Choose a password with at least 6 characters."), signInProblems("me@example.com", "", create = true))
        assertEquals(SignInProblems(null, "Enter your password."), signInProblems("me@example.com", "", create = false))
    }

    @Test fun shortPassword() =
        assertEquals(SignInProblems(null, "The password needs at least 6 characters."), signInProblems("me@example.com", "12345", create = true))

    @Test fun emptyFormNamesBoth() {
        val p = signInProblems("  ", "", create = true)!!
        assertNotNull(p.email); assertNotNull(p.password)
    }

    @Test fun badEmail() = listOf("me", "me@", "@example.com", "me you@example.com").forEach {
        assertEquals(it, SignInProblems("Check the email address. It should look like name@example.com.", null), signInProblems(it, "123456", create = true))
    }

    @Test fun filledIn() = assertNull(signInProblems(" me@example.com ", "123456", create = true))
}
