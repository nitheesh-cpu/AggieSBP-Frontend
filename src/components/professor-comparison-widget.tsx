"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useProfessorComparison } from "@/contexts/ProfessorComparisonContext";
import { getProfessors, type Professor } from "@/lib/api";
import { X, Star, Users, ArrowRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import Link from "@/components/app-link";

export function ProfessorComparisonWidget() {
  const { selectedProfessors, removeProfessor, clearAll } =
    useProfessorComparison();
  const [professorData, setProfessorData] = useState<Professor[]>([]);
  const isMobile = useIsMobile();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  // Load professor data when selected professors change
  useEffect(() => {
    const loadProfessorData = async () => {
      if (selectedProfessors.length > 0) {
        try {
          // Get all professors and filter for selected ones
          const allProfessors = await getProfessors({ limit: 1000 });
          const selectedData = allProfessors.filter((prof) =>
            selectedProfessors.includes(prof.id)
          );
          setProfessorData(selectedData);
        } catch (err) {
          console.error("Failed to load professor data for widget:", err);
        }
      } else {
        setProfessorData([]);
      }
    };

    loadProfessorData();
  }, [selectedProfessors]);

  if (selectedProfessors.length === 0) {
    return null;
  }

  const handleCompare = () => {
    setIsSheetOpen(false);
  };

  const ComparisonContent = () => (
    <>
      <div className="flex items-center gap-2 mb-4">
        <Users strokeWidth={1.5} className="w-5 h-5 text-text-muted" />
        <span className="font-medium text-text-heading">
          Compare Professors ({selectedProfessors.length}/4)
        </span>
      </div>

      <div className="space-y-3 mb-4">
        {professorData.map((professor) => (
          <div
            key={professor.id}
            className="flex items-center justify-between bg-canvas/50 rounded-lg p-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-raised rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">
                  {professor.name.charAt(0)}
                </span>
              </div>
              <div>
                <div className="text-sm font-medium text-text-heading">
                  {professor.name}
                </div>
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current text-accent" />
                  <span className="text-xs text-text-body">
                    {professor.overall_rating
                      ? professor.overall_rating.toFixed(1)
                      : "N/A"}
                  </span>
                  <span className="text-xs text-text-body">
                    ({professor.total_reviews} reviews)
                  </span>
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeProfessor(professor.id)}
              aria-label={`Remove ${professor.name} from comparison`}
              className="h-6 w-6 p-0 hover:bg-destructive/10"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <Link href="/compare?tab=professors" onClick={handleCompare}>
          <Button
            disabled={selectedProfessors.length < 2}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground mb-2"
          >
            Compare Selected
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>

        {isMobile && (
          <Button
            variant="outline"
            onClick={clearAll}
            className="w-full border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            Clear All
          </Button>
        )}

        {selectedProfessors.length < 2 && (
          <p className="text-xs text-text-body text-center mt-4">
            Select at least 2 professors to compare
          </p>
        )}
      </div>
    </>
  );

  // Mobile: Use Sheet/Drawer
  if (isMobile) {
    return (
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          <Button
            className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-6 z-50 w-14 h-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-2xl"
            size="lg"
          >
            <div className="flex flex-col items-center">
              <Users className="w-5 h-5" />
              <span className="text-xs font-medium">
                {selectedProfessors.length}
              </span>
            </div>
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="bg-card border-border">
          <SheetHeader>
            <SheetTitle className="text-text-heading">
              Professor Comparison
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <ComparisonContent />
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: Use Bottom Bar
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom)] bg-card border-t border-border shadow-lg">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-text-body" />
              <span className="font-medium text-text-heading">
                Comparing {selectedProfessors.length} Professor
                {selectedProfessors.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="flex items-center gap-2 max-w-2xl overflow-x-auto">
              {professorData.map((professor) => (
                <Card
                  key={professor.id}
                  className="flex items-center gap-2 px-3 py-2 bg-canvas border-border min-w-fit"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-raised rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-medium">
                        {professor.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-text-heading line-clamp-1">
                        {professor.name.split(" ").slice(-1)[0]}{" "}
                        {/* Show last name */}
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current text-accent" />
                        <span className="text-xs text-text-body">
                          {professor.overall_rating
                            ? professor.overall_rating.toFixed(1)
                            : "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeProfessor(professor.id)}
                    aria-label={`Remove ${professor.name} from comparison`}
                    className="p-1 h-auto text-text-body hover:text-destructive"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </Button>
                </Card>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={clearAll}
              className="text-text-body hover:text-destructive"
            >
              Clear All
            </Button>
            <Link href="/compare?tab=professors">
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-2"
              >
                Compare Now
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
