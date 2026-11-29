# SHASTRA — Product Information

> **Source of truth:** SHASTRA Pitch Deck, DynVault Pvt Ltd, 2026.  
> **Confidentiality:** The pitch deck is marked Confidential. Treat its contents as internal project information.

## 1. Product overview

SHASTRA is a tree-protection system designed to protect high-value trees from theft.

It uses a compact tracker installed into the tree trunk. The tracker sends a heartbeat every minute. If a tree is tilted, the tracker is tampered with, or its heartbeat becomes overdue, the system can alert the owner's phone.

The system is designed so that a phone signal is not required at the tree itself.

**Pitch deck headline:** A Heartbeat for Every Tree.

**Supporting message:** Protecting what takes decades to grow.

## 2. The problem

The pitch deck identifies these problems:

- High-value trees are targets for theft.
- A theft can destroy years of accumulated value.
- Existing security approaches, including guards and cameras, can fail.
- Theft may only be discovered the following morning, after the wood is gone.
- The deck states that most thefts on private land go unreported.

## 3. The solution

SHASTRA combines three main parts:

1. A tracker installed in the tree trunk.
2. A main gateway positioned approximately 35 feet up.
3. A mobile app for monitoring trees and receiving alerts.

The tracker is designed to be difficult to spot. Only a small bark-tone cap is visible at the tree surface.

The tracker sends a heartbeat every minute and can alert when tampering is detected.

## 4. How it works

### 4.1 Tracker — in the trunk

- Installed into the tree using a threaded body.
- Sends a heartbeat every minute.
- Uses LoRa radio.
- Includes GPS location capability.
- Includes a 6-axis IMU sensor.
- Designed to detect relevant movement or tampering events.

### 4.2 Main gateway — approximately 35 feet up

- Receives tracker heartbeats over LoRa.
- Relays information toward the cloud.
- Uses NB-IoT with satellite backup, according to the deck.
- Uses solar power and a battery.
- Has approximately one week of backup without sun, according to the deck.
- Includes GPS, a 6-axis IMU and PIR sensors.
- Sends its own heartbeat every minute.
- Can serve nearby farms through a shared gateway model.

### 4.3 Mobile app

The pitch deck describes these capabilities:

- All trees shown on one screen.
- Instant alerts when a tree is tampered with.
- A live farm map showing trees and the gateway.
- Visibility into the gateway and the farms it serves.

Do not invent additional app functionality.

## 5. Tracker specifications

| Specification | Pitch deck value |
|---|---|
| Body length | 62 mm |
| Body diameter | 18 mm |
| Cap diameter | 35 mm |
| Cap height | 13 mm |
| Radio | LoRa |
| Location | GPS |
| Sensor | 6-axis IMU |
| Heartbeat | Every 1 minute |
| Battery life | 3+ years (target) |
| Electronics | Custom 8-layer PCB |

The tracker includes a threaded body, battery, cap mount, bark-tone cap, 8-layer PCB and tuned LoRa + GPS antenna.

**Important:** The battery life is explicitly labelled a target in the pitch deck. Do not present it as a guaranteed or independently verified result.

## 6. Gateway specifications

| Specification | Pitch deck value |
|---|---|
| Installation height | About 35 ft |
| Radio | LoRa |
| Cloud connection | NB-IoT + satellite backup |
| Power | Solar + battery |
| Backup | About 1 week without sun |
| Sensors | 6-axis IMU, PIR |
| Location | GPS |
| Heartbeat | Every 1 minute |
| Sharing | Serves nearby farms |

## 7. Customer segments

The pitch deck identifies:

1. Sandalwood growers — primary target.
2. Agarwood growers.
3. Teak and red sanders plantations.
4. Institutions and campuses.
5. State forest departments.

## 8. Business model in the pitch deck

The deck presents a hardware purchase plus monthly monitoring model.

| Item | Deck price |
|---|---:|
| Tree tracker, installed | ₹5,999 per tree |
| Main gateway, shared by nearby farms | ₹75,000 |
| Monitoring | ₹49 per tree per month |

The deck also lists:

- Customer owns the hardware.
- Two-person installation.
- 12-month warranty.
- Monthly or yearly billing.

These are pitch-deck figures and terms, not independently verified current commercial offers. Confirm before publishing publicly.

## 9. Customer value

The pitch deck communicates four benefits:

- **Know in time:** The phone is alerted when something is wrong.
- **Find it faster:** The last GPS location helps identify where to search.
- **Proof on record:** A history can support complaints, claims and permits.
- **Costs shared:** Neighbouring farms can share one gateway's cost.

The deck uses the example of protecting a ₹1 lakh tree for ₹1.60 a day. Treat this as a pitch-deck calculation, not a universal price guarantee.

## 10. Market and rollout figures

The pitch deck provides the following market estimates:

| Market | Trees | Hardware value | Annual value |
|---|---:|---:|---:|
| TAM | 394M trees | ₹2,48,330 Cr | ₹23,181 Cr |
| SAM | 4.7M trees | ₹2,952 Cr | ₹275 Cr |
| SOM | 50,000 trees | ₹31.50 Cr | ₹2.94 Cr |

The deck's rollout targets:

- Launch: 1,000 trees.
- Year 1, Karnataka: 5,000 trees.
- Growth: 10,000 trees.
- Expansion: 25,000 trees.
- Year 3, five states: 50,000 trees.

The deck explicitly labels these as targets, not a forecast. Do not present them as achieved results.

## 11. Brand direction

The confirmed website brand palette is:

- Emerald — primary.
- White — base and contrast.
- Tangerine — accent.

Use official SHASTRA logo files from `../shastra/logo/`.

Do not invent new brand colours or alter the logo. Exact colour values must be sampled from the approved brand assets.

## 12. Available reference assets

Original assets are stored outside this website project in `../shastra/`.

Important assets include:

- `tracker.glb` — tracker 3D model.
- `T1_Tracker_Hero_4K.png`
- `T3_Tracker_Side_Elevation_4K.png`
- `T4_Tracker_Cap_Top_4K.png`
- `T5_Tracker_Tip_Thread_4K.png`
- `T6_Tracker_Exploded_4K.png`
- `T7_Tracker_Cutaway_Inside_4K.png`
- `T8_Tracker_Cap_Antenna_Macro_4K.png`
- `G1_Tower_Hero_4K.png`
- `G2_Tower_Top_View_4K.png`
- `G3_Tower_Elevation_4K.png`
- `G4_Gateway_Box_4K.png`
- `G5_Solar_Antenna_Head_4K.png`
- `G6_Base_MidBox_4K.png`
- `G7_CCTV_Camera_4K.png`
- `G8_Gateway_Box_Close_4K.png`
- `G9_Below_Box_Lamp_4K.png`
- `G10_Warning_Sign_4K.png`
- `G11_Base_Plinth_4K.png`
- `G12_Head_Low_Angle_4K.png`
- `S1_SubGateway_Hero_4K.png`
- `S2_SubGateway_Rear_Keyholes_4K.png`
- `S3_SubGateway_Side_Profile_4K.png`
- `S4_SubGateway_Front_Elevation_4K.png`
- `S5_SubGateway_Solar_Antenna_4K.png`

Use these assets only where they accurately represent the corresponding product component.

## 13. Content accuracy rules

1. This document and the pitch deck are the source of truth for product content.
2. Do not invent features, specifications, certifications, test results, integrations, customer names or performance claims.
3. Preserve qualifiers such as "target", "about", "approximately" and "planned".
4. Distinguish a proposed feature from an available or deployed feature.
5. Do not turn market estimates or rollout targets into achieved results.
6. Do not invent testimonials, customer logos or statistics.
7. If information is missing, leave it out or ask for clarification.
8. If a website design needs placeholder content, label it clearly as placeholder content.
9. Do not publish confidential internal information without approval.
10. Ask before changing product terminology or the meaning of a technical statement.

## 14. Reference priority

When sources disagree, follow this priority:

1. Explicit owner instructions.
2. The SHASTRA pitch deck for the product claims it contains.
3. Approved official brand assets for brand appearance.
4. This product information document.
5. Design and implementation suggestions, which must never override product facts.


