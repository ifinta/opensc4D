import saturnRings from "../../examples/4D/saturn_4d_rings.scad?raw";
import saturnGatewayJourney from "../../examples/4D/saturn_gateway_journey.scad?raw";
import saturnChaseCam from "../../examples/4D/saturn_chase_cam.scad?raw";
import subatomicAtom from "../../examples/4D/subatomic_4d_atom.scad?raw";
import tesseractMvp from "../../examples/4D/tesseract_mvp.scad?raw";
import portalAnimate from "../../examples/4D/portal_animate_4d.scad?raw";
import tesseractWExtrude from "../../examples/4D/tesseract_w_extrude.scad?raw";
import tesseractCsg from "../../examples/4D/tesseract_csg.scad?raw";
import samples001 from "../../examples/4D/4D-samples-001.scad?raw";
import samples002 from "../../examples/4D/4D-samples-002.scad?raw";

export interface ScadSample {
  id: string;
  label: string;
  filename: string;
  source: string;
}

export const BUILTIN_SAMPLES: ScadSample[] = [
  {
    id: "saturn_4d_rings",
    label: "Saturn 4D Three-World Gateway",
    filename: "saturn_4d_rings.scad",
    source: saturnRings,
  },
  {
    id: "saturn_gateway_journey",
    label: "Saturn Gateway Journey ($t)",
    filename: "saturn_gateway_journey.scad",
    source: saturnGatewayJourney,
  },
  {
    id: "saturn_chase_cam",
    label: "Saturn Elite Chase Camera ($t)",
    filename: "saturn_chase_cam.scad",
    source: saturnChaseCam,
  },
  {
    id: "subatomic_4d_atom",
    label: "Subatomic 4D Atom ($t)",
    filename: "subatomic_4d_atom.scad",
    source: subatomicAtom,
  },
  {
    id: "portal_animate_4d",
    label: "Portal Animate 4D ($t)",
    filename: "portal_animate_4d.scad",
    source: portalAnimate,
  },
  {
    id: "tesseract_mvp",
    label: "Tesseract MVP (30° XW)",
    filename: "tesseract_mvp.scad",
    source: tesseractMvp,
  },
  {
    id: "tesseract_w_extrude",
    label: "Tesseract (w_extrude)",
    filename: "tesseract_w_extrude.scad",
    source: tesseractWExtrude,
  },
  {
    id: "tesseract_csg",
    label: "Tesseract CSG",
    filename: "tesseract_csg.scad",
    source: tesseractCsg,
  },
  {
    id: "4d_samples_001",
    label: "4D Samples 001 (Hypersphere & Ring)",
    filename: "4D-samples-001.scad",
    source: samples001,
  },
  {
    id: "4d_samples_002",
    label: "4D Samples 002 (Gravity Well)",
    filename: "4D-samples-002.scad",
    source: samples002,
  },
];
