import React from 'react';
import { Archive, RotateCcw, Trash2, Calendar, AlertCircle } from 'lucide-react';
import type { PetProfile } from '../../../schemas';
import './ArchivedPetsSection.css';

interface ArchivedPetsSectionProps {
  archivedPets: PetProfile[];
  isLoading: boolean;
  onRestorePet: (pet: PetProfile) => void;
  onDeletePet: (id: string) => void;
}

export const ArchivedPetsSection: React.FC<ArchivedPetsSectionProps> = ({
  archivedPets,
  isLoading,
  onRestorePet,
  onDeletePet,
}) => {
  if (isLoading) {
    return (
      <div className="archived-pets-loading">
        <p>Loading archived pets from Atlas...</p>
      </div>
    );
  }

  if (archivedPets.length === 0) {
    return (
      <div className="archived-pets-empty">
        <Archive size={42} className="archived-pets-empty-icon" />
        <h3 className="archived-pets-empty-title">No Archived Pets</h3>
        <p className="archived-pets-empty-text">
          When pets are archived (e.g. memorialized, rehomed, or temporarily inactive), they are preserved securely in MongoDB Atlas and listed here.
        </p>
      </div>
    );
  }

  return (
    <div className="archived-pets-container">
      <div className="archived-pets-notice">
        <AlertCircle size={17} className="archived-pets-notice-icon" />
        <span>
          Archived pet records retain complete health histories, vaccine logs, and prescriptions. You can restore them to Active anytime.
        </span>
      </div>

      <div className="archived-pets-grid">
        {archivedPets.map((pet) => {
          const photo =
            pet.photoUrl ||
            (pet as any).avatar ||
            'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=400&auto=format&fit=crop&q=80';
          const archiveDate = pet.archivedAt ? new Date(pet.archivedAt).toLocaleDateString() : 'Archived';
          const reasonText = pet.archivedReason || (pet as any).archiveReason || 'Inactive';

          return (
            <div key={pet._id} className="archived-pet-card">
              <div className="archived-pet-media">
                <img src={photo} alt={pet.name} className="archived-pet-photo" />
                <span className="archived-pet-badge">🗄️ {reasonText}</span>
              </div>

              <div className="archived-pet-body">
                <div className="archived-pet-header">
                  <h4 className="archived-pet-name">{pet.name}</h4>
                  <span className="archived-pet-breed">
                    {pet.species} · {pet.breed}
                  </span>
                </div>

                <div className="archived-pet-date">
                  <Calendar size={13} />
                  <span>Archived on {archiveDate}</span>
                </div>

                <div className="archived-pet-actions">
                  <button
                    type="button"
                    className="archived-pet-restore-btn"
                    onClick={() => onRestorePet(pet)}
                  >
                    <RotateCcw size={14} /> Restore to Active
                  </button>
                  <button
                    type="button"
                    className="archived-pet-delete-btn"
                    onClick={() => pet._id && onDeletePet(pet._id)}
                    title="Permanently delete pet"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
