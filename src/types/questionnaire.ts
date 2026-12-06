import { Experiment } from "./experiment";
import { InteractionType } from "./interactiontype";
import { Question } from "./question";
import { Species } from "./species";

export interface Questionnaire{
  ID: string;
  experiment: Experiment;
  experimentID?: string;
  identifier: string;
  interactionType: InteractionType
  name: string;
  questions: Array<Question>;
  species?: Species | null; // set when only reports of this species receive the questionnaire
}

export interface AddQuestionnaire{
  experimentID: string;
  identifier: string;
  interactionTypeID: string;
  name: string;
  speciesID?: string; // left out for every species
}

export interface UpdatedQuestionnaire{
  experimentID: string;
  identifier: string;
  interactionTypeID: string;
  name: string;
  speciesID?: string; // left out clears the species
}
