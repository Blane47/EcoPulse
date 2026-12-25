const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const Bin = require('../models/Bin');
const Collector = require('../models/Collector');
const Schedule = require('../models/Schedule');
const Report = require('../models/Report');
const { today: todayStr, addDays, dayStart, weekdayOf } = require('../utils/dates');

exports.getRecentActivity = async (req, res, next) => {
  try {
    const { collectorId } = req.query;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    // A collector's profile asks for just their activity
    const filter = {};
    if (collectorId !== undefined) {
      if (!mongoose.isValidObjectId(collectorId)) return res.status(400).json({ message: 'Invalid collector id' });
      filter.collector = collectorId;
    }
    const activities = await Activity.find(filter)
      .populate('collector', 'name')
      .populate('bin', 'binId location')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json(activities);
  } catch (error) {
    next(error);
  }
};

exports.logCollection = async (req, res, next) => {
  try {
    const { collectorId, binId } = req.body;

    const bin = await Bin.findById(binId);
    if (!bin) return res.status(404).json({ message: 'Bin not found' });

    const collector = await Collector.findById(collectorId);
    if (!collector) return res.status(404).json({ message: 'Collector not found' });

    // Reset bin fill level
    bin.fillLevel = 0;
    bin.lastCollected = new Date();
    await bin.save();

    // Update collector stats
    collector.collectionsToday += 1;
    collector.collectionsMonth += 1;
    await collector.save();

    const activity = await Activity.create({
      collector: collectorId,
      bin: binId,
      zone: bin.zone,
      action: 'collected',
      status: 'completed',
    });

    res.status(201).json(activity);
  } catch (error) {
    next(error);
  }
};

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [totalBins, overdueBins, activeCollectors, collectionsToday] = await Promise.all([
      Bin.countDocuments(),
      Bin.countDocuments({ status: 'critical' }),
      Collector.countDocuments({ status: 'active' }),
      Activity.countDocuments({
        createdAt: { $gte: dayStart(todayStr()) },
        action: 'collected',
      }),
    ]);

    const collectionsByZone = await Activity.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      },
      { $group: { _id: '$zone', collections: { $sum: 1 } } },
    ]);

    res.json({
      totalBins,
      overdueBins,
      activeCollectors,
      collectionsToday,
      collectionsByZone,
    });
  } catch (error) {
    next(error);
  }
};

// Everything the Reports page, the map's zone panel and the dashboard charts show,
// computed from the database. "Overdue" means a critical bin (>= 80% full).
const ZONES = ['Molyko', 'Great Soppo', 'Bonduma', 'Buea Town'];

const zoneStatus = ({ totalBins, critical, health, avgFill }) => {
  if (!totalBins) return 'optimal';
  if (health < 60) return 'critical';
  if (critical > 0 || avgFill >= 50) return 'warning';
  return 'optimal';
};

exports.getAnalytics = async (req, res, next) => {
  try {
    // Day boundaries in the municipality's time zone (see utils/dates)
    const day = todayStr();
    const today = dayStart(day);
    const yesterday = dayStart(addDays(day, -1));
    const weekStart = dayStart(addDays(day, -6));
    const monthStart = dayStart(`${day.slice(0, 8)}01`);
    const collected = { action: 'collected' };

    const [
      totalCollections, collectionsToday, collectionsYesterday,
      binsByZone, binsByType, avgFillAgg, perDay, perZoneWeek, openReports,
      schedules, collectors, assignedCounts, monthByCollector,
    ] = await Promise.all([
      Activity.countDocuments(collected),
      Activity.countDocuments({ ...collected, createdAt: { $gte: today } }),
      Activity.countDocuments({ ...collected, createdAt: { $gte: yesterday, $lt: today } }),
      Bin.aggregate([{ $group: {
        _id: '$zone',
        totalBins: { $sum: 1 },
        critical: { $sum: { $cond: [{ $eq: ['$status', 'critical'] }, 1, 0] } },
        warning: { $sum: { $cond: [{ $eq: ['$status', 'warning'] }, 1, 0] } },
        avgFill: { $avg: '$fillLevel' },
      } }]),
      Bin.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
      Bin.aggregate([{ $group: { _id: null, avgFill: { $avg: '$fillLevel' } } }]),
      Activity.find({ ...collected, createdAt: { $gte: weekStart } }, 'createdAt').lean(),
      Activity.aggregate([
        { $match: { ...collected, createdAt: { $gte: weekStart } } },
        { $group: { _id: '$zone', count: { $sum: 1 } } },
      ]),
      Report.aggregate([
        { $match: { status: { $ne: 'collected' } } },
        { $group: { _id: '$zone', count: { $sum: 1 } } },
      ]),
      Schedule.find({}, 'zone day').lean(),
      Collector.find({ operatorId: null }, 'name zone status efficiency').lean(),
      Bin.aggregate([
        { $match: { assignedCollector: { $ne: null } } },
        { $group: { _id: '$assignedCollector', count: { $sum: 1 } } },
      ]),
      Activity.aggregate([
        { $match: { ...collected, createdAt: { $gte: monthStart } } },
        { $group: { _id: '$collector', count: { $sum: 1 } } },
      ]),
    ]);

    const byId = (rows) => Object.fromEntries(rows.map((r) => [String(r._id), r]));
    const zoneBins = byId(binsByZone);
    const zoneWeek = byId(perZoneWeek);
    const zoneReports = byId(openReports);

    const zones = ZONES.map((zone) => {
      const b = zoneBins[zone] || { totalBins: 0, critical: 0, warning: 0, avgFill: 0 };
      const health = b.totalBins ? Math.round((100 * (b.totalBins - b.critical)) / b.totalBins) : 100;
      const z = {
        zone,
        totalBins: b.totalBins,
        critical: b.critical,
        warning: b.warning,
        avgFill: Math.round(b.avgFill || 0),
        health,
        openReports: zoneReports[zone]?.count || 0,
        collections7d: zoneWeek[zone]?.count || 0,
      };
      z.status = zoneStatus(z);
      z.alerts = z.critical + z.warning + z.openReports;
      return z;
    });

    // Last 7 days, oldest first. "Scheduled" = bins in the zones whose collection day it is.
    const binsInZone = Object.fromEntries(zones.map((z) => [z.zone, z.totalBins]));
    const daily = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(day, i - 6);
      const start = dayStart(date);
      const end = dayStart(addDays(date, 1));
      const weekday = weekdayOf(date);
      daily.push({
        date,
        day: weekday.slice(0, 3),
        actual: perDay.filter((a) => a.createdAt >= start && a.createdAt < end).length,
        scheduled: schedules.filter((s) => s.day === weekday).reduce((n, s) => n + (binsInZone[s.zone] || 0), 0),
      });
    }

    const assigned = byId(assignedCounts);
    const month = byId(monthByCollector);

    res.json({
      totals: {
        totalCollections,
        collections7d: perDay.length,
        collectionsToday,
        collectionsYesterday,
        totalBins: zones.reduce((n, z) => n + z.totalBins, 0),
        overdueBins: zones.reduce((n, z) => n + z.critical, 0),
        avgFill: Math.round(avgFillAgg[0]?.avgFill || 0),
        zonesAtRisk: zones.filter((z) => z.status !== 'optimal').length,
      },
      daily,
      binTypes: binsByType.map((t) => ({ type: t._id, count: t.count })),
      zones,
      collectors: collectors.map((c) => ({
        _id: c._id,
        name: c.name,
        zone: c.zone,
        status: c.status,
        efficiency: c.efficiency,
        binsAssigned: assigned[String(c._id)]?.count || 0,
        collectionsMonth: month[String(c._id)]?.count || 0,
      })),
    });
  } catch (error) {
    next(error);
  }
};
