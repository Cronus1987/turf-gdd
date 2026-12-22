package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

class EngineTest {
    private val today = LocalDate.of(2026, 12, 5)

    private fun wx(mean: Double): WeatherCache {
        val archive = generateSequence(today.minusYears(2)) { it.plusDays(1) }.takeWhile { it.isBefore(today.minusDays(6)) }
            .map { WeatherDay(it.toString(), mean + 7, mean - 7, 1.0, 5.0) }.toList()
        val recent = generateSequence(today.minusDays(92)) { it.plusDays(1) }.takeWhile { !it.isAfter(today.plusDays(15)) }
            .map { WeatherDay(it.toString(), mean + 7, mean - 7) }.toList()
        return WeatherCache(0.0, 0.0, archive, 1, recent, 1, today.toString())
    }

    @Test fun dailyGddFormula() {
        assertEquals(10.0, dailyGdd(30.0, 10.0, 10.0), 1e-9)
        assertEquals(0.0, dailyGdd(12.0, 2.0, 10.0), 1e-9)
    }

    @Test fun cycleAndPrediction() {
        val e = Engine(wx(20.0), 10.0, today) // 10 GDD/day
        val data = AppData(primo = listOf(PrimoApp(1, today.minusDays(9).toString(), 1.0, 100.0)))
        val c = e.cycle(data)
        assertEquals(100.0, c.gddSince, 1e-6) // 10 days incl. today
        assertEquals(today.minusDays(9).plusDays(21), c.predicted) // 22 days to reach 220
        val p = e.projection(data, 60)
        assertTrue(p.count { it.reapply } >= 2)
    }

    @Test fun autoReminderUsesGdd() {
        val e = Engine(wx(25.0), 10.0, today) // 15 GDD/day
        val entry = InputEntry(1, today.toString(), product = "Fert", rate = 1.0, category = InputCategory.FERT_LIQUID.name)
        val d = e.due(entry)!!
        assertEquals(today.plusDays(13), d.date) // 200 GDD / 15 per day
    }

    @Test fun deltaTMatchesTables() {
        assertEquals(7.0, deltaT(25.0, 50.0), 0.4) // wet bulb ~17.9°C
        assertTrue(deltaT(20.0, 95.0) < 1.0)
    }

    @Test fun sprayWindowRating() {
        val s = Settings()
        val day = today.plusDays(1)
        val calm = (0..23).map { com.turfgdd.app.data.HourWx("%sT%02d:00".format(day, it), 20.0, 60.0, 8.0, 12.0, 0.0, 0.0) }
        val windy = calm.map { if (it.time.endsWith("19:00")) it.copy(wind = 30.0, gust = 45.0) else it }
        val wx = WeatherCache(0.0, 0.0, hourly = windy)
        val ws = Spray.windows(wx, s, days = 2, now = today.atTime(12, 0))
        val am = ws.first { it.date == day && it.morning }
        val pm = ws.first { it.date == day && !it.morning }
        assertEquals(Light.GREEN, am.light)
        assertEquals(Light.RED, pm.light)
        assertEquals(3, am.hours.size)
        assertEquals(2, pm.hours.size)
    }

    @Test fun regulationShape() {
        assertEquals(1.0, regulationAt(220.0 / 1.3, 220.0), 1e-9)
        assertTrue(regulationAt(220.0, 220.0) > 0.6)
        assertTrue(regulationAt(360.0, 220.0) < 0.0)
        assertTrue(regulationAt(15.0, 220.0) > 0.3)
        val e = Engine(wx(20.0), 10.0, today)
        val data = AppData(primo = listOf(PrimoApp(1, today.minusDays(5).toString(), 1.0, 100.0)))
        val reg = e.regulationOutlook(data, 60).map { it.second }
        assertTrue(reg.drop(30).all { it > 50.0 }) // overlapping reapplications keep it high
    }

    @Test fun nitrogenMaths() {
        assertEquals(32.0, parseN("32-0-5")!!, 1e-9)
        assertEquals(30.0, parseN("~30-0.3-10 (approx)")!!, 1e-9)
        assertEquals(7.2, parseN("6% Fe + 7.2% N (nitrate)")!!, 1e-9)
        assertEquals(46.0, parseN("46")!!, 1e-9)
        assertEquals(20.0, parseN("N 20%")!!, 1e-9)
        assertEquals(null, parseN("6.3% Fe"))
        assertEquals(null, parseN("MCPA 150 g/L + dicamba 25 g/L"))
        // 25 g/m² = 2.5 kg/100 m² of 32% N = 0.8 kg N per 100 m²
        val e = InputEntry(1, today.toString(), product = "F", rate = 25.0, rateUnit = "g/m²", npk = "32-0-5")
        assertEquals(0.8, nPer100(e, 100.0)!!, 1e-9)
        val eng = Engine(wx(20.0), 10.0, today)
        val nb = eng.nBudget(AppData(inputs = listOf(e)))
        assertEquals(0.8, nb.applied, 1e-9)
        assertEquals(1.4, nb.target, 1e-9)
        assertTrue(nb.defaultTarget)
    }

    @Test fun growthPotentialPeaksAt31() {
        assertEquals(100.0, growthPotential(31.0), 1e-9)
        assertTrue(growthPotential(40.0) < growthPotential(31.0))
        assertTrue(growthPotential(10.0) < 2.0)
    }

    @Test fun zonesFilterEntries() {
        val z1 = com.turfgdd.app.data.Zone(1, "Front", 50.0); val z2 = com.turfgdd.app.data.Zone(2, "Back", 80.0)
        val d = AppData(zones = listOf(z1, z2), primo = listOf(
            PrimoApp(1, "2026-11-01", 1.0, 50.0, zoneId = 1), PrimoApp(2, "2026-11-10", 1.0, 80.0, zoneId = 2),
            PrimoApp(3, "2026-10-01", 1.0, 130.0, zoneId = 0)))
        assertEquals(listOf(1L, 3L), d.forZone(z1).primo.map { it.id })
        assertEquals(80.0, d.forZone(z2).settings.lawnAreaM2, 1e-9)
    }

    @Test fun allAreasView() {
        val z1 = com.turfgdd.app.data.Zone(1, "Front", 50.0); val z2 = com.turfgdd.app.data.Zone(2, "Back", 150.0)
        val d = AppData(zones = listOf(z1, z2), primo = listOf(
            PrimoApp(1, "2026-11-01", 1.0, 50.0, zoneId = 1), PrimoApp(2, "2026-11-10", 1.0, 150.0, zoneId = 2)),
            inputs = listOf(InputEntry(1, today.toString(), product = "F", rate = 25.0, rateUnit = "g/m²", npk = "32-0-5", zoneId = 1)))
        val all = d.forView(com.turfgdd.app.data.ALL_ZONES)
        assertEquals(listOf(1L, 2L), all.primo.map { it.id })
        assertEquals(200.0, all.settings.lawnAreaM2, 1e-9)
        assertEquals(listOf(2L), d.forView(2).primo.map { it.id })
        // 0.8 kg N/100 m² on the front (50 of 200 m²) = 0.2 kg N per 100 m² of the whole lawn
        val eng = Engine(wx(20.0), 10.0, today)
        assertEquals(0.2, eng.nBudget(all).applied, 1e-9)
        assertEquals(0.8, eng.nBudget(d.forView(1)).applied, 1e-9)
    }

    @Test fun productNeededPerZone() {
        val zones = listOf(com.turfgdd.app.data.Zone(1L, "Front", 120.0), com.turfgdd.app.data.Zone(2L, "Back", 80.0))
        val p = Product(1L, "Fert", rate = 25.0, price = 50.0, packSize = 20.0, packUnit = "kg")
        val x = productNeeded(25.0, "g/m²", zones, p)!!
        assertEquals(3.0, x.rows[0].qty, 1e-9); assertEquals(2.0, x.rows[1].qty, 1e-9); assertEquals(5.0, x.total.qty, 1e-9)
        assertEquals(12.5, x.total.cost!!, 1e-9); assertEquals(0.25, x.packs!!, 1e-9); assertEquals("kg", x.measure)
        val t = productNeeded(10.0, "kg total", zones)!!
        assertEquals(6.0, t.rows[0].qty, 1e-9); assertEquals(10.0, t.total.qty, 1e-9)
        val l = productNeeded(5.0, "L/ha", zones, p)!!
        assertEquals("L", l.measure); assertEquals(0.1, l.total.qty, 1e-9); assertNull(l.packs)
        assertNull(productNeeded(0.0, "g/m²", zones))
    }

    @Test fun zoneGrassModels() {
        val back = com.turfgdd.app.data.Zone(2, "Back", 50.0, modelPreset = ModelPreset.RYEGRASS.id, baseTempC = 0.0, reapplyGdd = 200.0)
        val front = com.turfgdd.app.data.Zone(1, "Front", 50.0)
        val all = AppData(zones = listOf(front, back),
            primo = listOf(PrimoApp(1, today.minusDays(9).toString(), 1.0, 100.0)))
        val e = Engine(wx(20.0), all.settings, today) // lawn default couch: 10 GDD/day
        // Front follows the lawn default (base 10)
        assertEquals(100.0, e.cycle(all.forZone(front)).gddSince, 1e-6)
        assertEquals(220.0, e.cycle(all.forZone(front)).threshold, 1e-9)
        // Back is ryegrass: base 0 -> 20 GDD/day, interval 200
        val c = e.cycle(all.forZone(back))
        assertEquals(200.0, c.gddSince, 1e-6)
        assertEquals(200.0, c.threshold, 1e-9)
        assertTrue(all.forZone(back).settings.coolSeason())
        assertFalse(all.forZone(front).settings.coolSeason())
        // Sibling engines are cached and cool-season days use the cool GP curve
        val ce = e.forSettings(all.forZone(back).settings)
        assertSame(ce, e.forSettings(all.forZone(back).settings))
        assertEquals(100.0, ce.day(today).gp()!!, 1e-6) // mean 20°C = cool-season optimum
        assertTrue(e.day(today).gp()!! < 50.0)
        // A single zone always uses the lawn default
        val single = AppData(zones = listOf(back))
        assertEquals(10.0, single.forZone(back).settings.baseTempC, 1e-9)
    }

    @Test fun grassPresets() {
        listOf(ModelPreset.BUFFALO, ModelPreset.ZOYSIA, ModelPreset.KIKUYU).forEach {
            assertEquals(10.0, it.base, 1e-9); assertEquals(220.0, it.threshold, 1e-9); assertFalse(it.cool)
        }
        listOf(ModelPreset.RYEGRASS, ModelPreset.KBG, ModelPreset.TALL_FESCUE).forEach {
            assertEquals(0.0, it.base, 1e-9); assertEquals(200.0, it.threshold, 1e-9); assertTrue(it.cool)
        }
        assertEquals(100.0, growthPotential(20.0, cool = true), 1e-9)
    }

    @Test fun productStock() {
        val at = 1_764_547_200_000L // stocktake time
        val prod = Product(7, "Fert", rate = 2.5, rateUnit = "kg/100 m²", packSize = 10.0, packUnit = "kg",
            stockTracked = true, stockQty = 20.0, stockDate = "2026-12-01", stockAt = at)
        val zones = listOf(com.turfgdd.app.data.Zone(1, "Front", 100.0), com.turfgdd.app.data.Zone(2, "Back", 200.0))
        fun log(id: Long, date: String, rate: Double, unit: String, zone: Long) =
            InputEntry(id, date, product = "Fert", rate = rate, rateUnit = unit, zoneId = zone, productId = 7)
        val before = log((at - 1000) * 1000, "2026-12-01", 2.5, "kg/100 m²", 1)
        val old = log(5, "2026-11-20", 2.5, "kg/100 m²", ALL_ZONES)
        val back = log((at + 1000) * 1000, "2026-12-02", 2.5, "kg/100 m²", 2)
        val ml = log((at + 2000) * 1000, "2026-12-03", 50.0, "mL/100 m²", 1)
        var d = AppData(zones = zones, products = listOf(prod), inputs = listOf(before, old, back, ml))
        var s = stockOf(prod, d)!!
        assertEquals(15.0, s.left, 1e-9); assertEquals(1, s.unknown); assertEquals(7.5, s.warnAt, 1e-9)
        assertEquals(StockStatus.OK, s.status)
        val all = log((at + 3000) * 1000, "2026-12-04", 2.5, "kg/100 m²", ALL_ZONES)
        d = AppData(zones = zones, products = listOf(prod), inputs = listOf(back, all, all.copy(id = all.id + 1000)))
        s = stockOf(prod, d)!!
        assertEquals(0.0, s.left, 1e-9); assertEquals(StockStatus.OUT, s.status)
        assertEquals(10.0, stockOf(prod.boughtMore(10.0), d)!!.left, 1e-9)
        assertEquals(StockStatus.LOW, stockOf(prod.copy(lowStockAt = 16.0), AppData(zones = zones, products = listOf(prod), inputs = listOf(back)))!!.status)
        assertNull(stockOf(prod.copy(stockTracked = false), d))
        val low = runningLow(AppData(zones = zones, products = listOf(prod), inputs = listOf(back, all, back.copy(id = back.id + 5))), listOf(all))
        assertEquals(1, low.size); assertEquals(2.5, low[0].left, 1e-9); assertEquals(7.5, low[0].need, 1e-9)
        assertEquals("stock-7-out-2026-12-01-20.000", stockAlertKey(prod, s))
    }

    @Test fun pgrStock() {
        val pgr = Product(9, "PGR", packUnit = "L", packSize = 1.0, stockTracked = true, stockQty = 0.015, stockDate = "2026-11-01")
        val apps = listOf(PrimoApp(1, "2026-11-10", 2.0, 300.0), PrimoApp(2, "2026-12-01", 2.0, 300.0))
        val d = AppData(settings = Settings(pgrProductId = 9, lawnAreaM2 = 300.0), products = listOf(pgr), primo = apps)
        val s = stockOf(pgr, d)!!
        assertEquals(0.003, s.left, 1e-9); assertEquals(0.006, s.warnAt, 1e-9); assertEquals(StockStatus.LOW, s.status)
        assertEquals(1, runningLow(d, emptyList()).size)
    }

    @Test fun diseaseRisk() {
        val today = java.time.LocalDate.of(2026, 12, 5)
        fun hours(f: (Int) -> Pair<Double, Double>) = (-6..5).flatMap { k ->
            val d = today.plusDays(k.toLong())
            (0..23).map { h -> val (t, rh) = f(h); com.turfgdd.app.data.HourWx("${d}T${"%02d".format(h)}:00", temp = t, rh = rh) }
        }
        assertEquals(21.72, com.turfgdd.app.gdd.Diseases.smithKerns(70.0, 20.0) * 100, 0.01)
        val humid = WeatherCache(0.0, 0.0, hourly = hours { h -> if (h in 10..17) 32.0 to 70.0 else 22.0 to 95.0 })
        val all = AppData()
        val r = com.turfgdd.app.gdd.Diseases.risk(all, humid, today)
        fun lvl(id: String) = r.first { it.disease.id == id }.days.first { it.date == today }.level
        assertEquals(com.turfgdd.app.gdd.Risk.HIGH, lvl("pythium"))
        assertEquals(com.turfgdd.app.gdd.Risk.HIGH, lvl("dollar"))
        assertFalse(r.any { it.disease.id == "brownpatch" })
        val a1 = com.turfgdd.app.gdd.Diseases.alerts(all, humid, today).first { it.key.startsWith("disease-pythium") }
        val a2 = com.turfgdd.app.gdd.Diseases.alerts(all, humid, today.plusDays(1), listOf(a1.key)).first { it.key.startsWith("disease-pythium") }
        assertEquals(a1.key, a2.key)
        val off = all.copy(settings = all.settings.copy(diseaseOff = "pythium"))
        assertFalse(com.turfgdd.app.gdd.Diseases.risk(off, humid, today).any { it.disease.id == "pythium" })
    }

    @Test fun mowingGuide() {
        val e = Engine(wx(31.0), 10.0, today) // warm-season optimum: GP 100%, couch 4.5 mm/day
        val noPgr = AppData(mows = listOf(MowEntry(1, today.minusDays(1).toString(), 25.0)))
        val z = noPgr.currentZone()
        assertEquals(25.0, targetHeight(noPgr, z), 1e-9) // couch guide default
        val p = e.mowPlan(noPgr, 25.0)
        assertEquals(37.5, p.mowAtMm!!, 1e-9)
        // 12.5 mm of growth at 4.5 mm/day: reached on the 3rd day after the cut
        assertEquals(today.minusDays(1).plusDays(3), p.next)
        assertEquals(12.5 / 4.5, p.intervalDays!!, 1e-6)
        assertEquals("about 3× a week", mowFrequencyText(p.intervalDays))
        // PGR at peak suppression roughly halves growth, so the next mow comes later
        val withPgr = noPgr.copy(primo = listOf(PrimoApp(1, today.minusDays(8).toString(), 1.0, 100.0)))
        assertTrue(e.mowPlan(withPgr, 25.0).next!!.isAfter(p.next))
        // Overdue: last cut long ago
        val old = AppData(mows = listOf(MowEntry(1, today.minusDays(10).toString(), 25.0)))
        assertTrue(e.mowPlan(old, 25.0).due(today))
        // Own heights: lawn cut height, then a zone's own
        assertEquals(15.0, targetHeight(noPgr.copy(settings = noPgr.settings.copy(mowHeightMm = 15.0)), z), 1e-9)
        val a = com.turfgdd.app.data.Zone(2, "Front", 50.0, mowHeightMm = 30.0)
        val b = com.turfgdd.app.data.Zone(3, "Back", 50.0, modelPreset = ModelPreset.BUFFALO.id)
        val multi = AppData(zones = listOf(a, b), settings = Settings(mowHeightMm = 20.0))
        assertEquals(30.0, targetHeight(multi, a), 1e-9)
        assertEquals(40.0, targetHeight(multi, b), 1e-9) // own grass: buffalo guide, not the lawn height
        // Cold: slow growth, raise the cut
        val cold = Engine(wx(8.0), 10.0, today).mowPlan(noPgr, 25.0)
        assertEquals(MowStress.COLD, cold.stress)
        assertEquals(30.0, cold.raiseToMm!!, 1e-9)
        assertNull(cold.intervalDays)
    }
}
