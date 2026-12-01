import { jsPDF } from 'jspdf';
import type {
  BudgetRealityCheck,
  Destination,
  FairnessMetrics,
  Itinerary,
  TravelPreference,
  Trip,
} from '../shared/types.ts';

export function buildTripPdfBuffer(params: {
  trip: Trip;
  destination?: Destination;
  prefA?: TravelPreference;
  prefB?: TravelPreference;
  itinerary?: Itinerary;
  fairness?: FairnessMetrics;
  budget?: BudgetRealityCheck;
}): Uint8Array {
  const { trip, destination, prefA, prefB, itinerary, fairness, budget } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 48;

  const checkPageBreak = (needed = 40) => {
    if (y + needed > 785) {
      doc.addPage();
      y = 48;
    }
  };

  // Header Banner
  doc.setFillColor(11, 21, 40);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setTextColor(45, 212, 191);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('DUOTRIP COLLABORATIVE ITINERARY', margin, 36);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text(trip.title, margin, 64);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(203, 213, 225);
  const destLabel = destination ? `${destination.name}, ${destination.country}` : 'Destination Pending';
  doc.text(
    `${destLabel}  |  ${trip.startDate} to ${trip.endDate} (${trip.daysCount} days)`,
    margin,
    86
  );

  y = 132;

  // Travellers & Travel DNA Summary
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Travellers & Travel DNA', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const dnaALabel = prefA ? `${trip.travellerAName}: ${prefA.travelDna.archetype} (Budget $${prefA.budgetPerPerson.toLocaleString()})` : `${trip.travellerAName}: Quiz pending`;
  const dnaBLabel = prefB ? `${trip.travellerBName}: ${prefB.travelDna.archetype} (Budget $${prefB.budgetPerPerson.toLocaleString()})` : `${trip.travellerBName}: Quiz pending`;
  doc.text(dnaALabel, margin, y);
  y += 15;
  doc.text(dnaBLabel, margin, y);
  y += 15;

  if (fairness) {
    doc.setTextColor(13, 148, 136);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Fairness Index: ${fairness.fairnessIndex}% (${fairness.status}) — ${trip.travellerAName}: ${fairness.countA} picks | ${trip.travellerBName}: ${fairness.countB} picks | Shared: ${fairness.countBoth} picks`,
      margin,
      y
    );
    y += 22;
  } else {
    y += 10;
  }

  // Day-wise Itinerary
  if (itinerary && itinerary.days.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Day-by-Day Itinerary', margin, y);
    y += 18;

    for (const day of itinerary.days) {
      checkPageBreak(70);
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y - 12, contentWidth, 22, 'F');
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text(
        `Day ${day.dayNumber} (${day.dateLabel}) — Mood: ${day.mood} | Weather: ${day.weatherCondition} ${day.weatherTempC}°C`,
        margin + 8,
        y + 3
      );
      y += 22;

      for (const act of day.activities) {
        checkPageBreak(44);
        const activeTitle = act.usingAlternative ? `${act.indoorAlternative.title} [Plan B Indoor]` : act.title;
        const activeLoc = act.usingAlternative ? act.indoorAlternative.locationName : act.locationName;
        const activeCost = act.usingAlternative
          ? act.indoorAlternative.estimatedCostPerPerson
          : act.estimatedCostPerPerson;
        const ownerName =
          act.owner === 'A' ? trip.travellerAName : act.owner === 'B' ? trip.travellerBName : 'Both Travellers';

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`${act.timeSlot}: ${activeTitle}`, margin + 8, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Location: ${activeLoc}  |  Pick: ${ownerName}  |  Est. $${activeCost}/person`,
          margin + 8,
          y + 12
        );
        y += 28;
      }
      y += 6;
    }
  }

  // Budget Breakdown
  if (budget) {
    checkPageBreak(150);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Estimated Budget Breakdown', margin, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(budget.disclaimer, margin, y);
    y += 16;

    for (const cat of budget.categories) {
      checkPageBreak(20);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(cat.label, margin, y);
      doc.text(`$${cat.perPersonUsd.toLocaleString()} / person  ($${cat.estimatedTotalUsd.toLocaleString()} total)`, margin + 270, y);
      y += 15;
    }

    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(
      `Total Estimated Cost: $${budget.totalTripEstimateUsd.toLocaleString()} ($${budget.perPersonEstimateUsd.toLocaleString()} per person)`,
      margin,
      y
    );
    y += 24;
  }

  // Important Locations
  if (destination && destination.places.length > 0) {
    checkPageBreak(90);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`Key Locations in ${destination.name}`, margin, y);
    y += 16;

    for (const place of destination.places) {
      checkPageBreak(20);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `• ${place.name} (${place.category}) — ${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`,
        margin + 4,
        y
      );
      y += 14;
    }
  }

  const arrayBuffer = doc.output('arraybuffer');
  return new Uint8Array(arrayBuffer);
}
