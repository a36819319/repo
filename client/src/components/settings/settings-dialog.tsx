import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/hooks/use-theme";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { 
  insertCourseSchema, 
  insertWeightSystemSchema, 
  insertWeightCategorySchema,
  type Course, 
  type WeightSystem, 
  type WeightCategory,
  type InsertWeightSystem,
  type InsertWeightCategory
} from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Edit3, Sun, Moon, Monitor, Plus, Trash2, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const editCourseSchema = insertCourseSchema.extend({
  id: z.string(),
});

const createWeightSystemSchema = insertWeightSystemSchema.extend({
  categories: z.array(z.object({
    name: z.string().min(1, "Category name is required"),
    weight: z.number().min(0).max(100),
  })).min(1, "At least one category is required"),
});

export default function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [showCreateWeightSystem, setShowCreateWeightSystem] = useState(false);
  const [editingWeightSystem, setEditingWeightSystem] = useState<WeightSystem | null>(null);

  const { data: courses = [] } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: weightSystems = [] } = useQuery<(WeightSystem & { categories: WeightCategory[] })[]>({
    queryKey: ["/api/weight-systems"],
  });

  const editCourseForm = useForm<z.infer<typeof editCourseSchema>>({
    resolver: zodResolver(editCourseSchema),
    defaultValues: {
      id: "",
      name: "",
      code: "",
      credits: 3,
    },
  });

  const weightSystemForm = useForm<z.infer<typeof createWeightSystemSchema>>({
    resolver: zodResolver(createWeightSystemSchema),
    defaultValues: {
      name: "",
      courseId: null,
      isActive: true,
      categories: [
        { name: "Homework", weight: 30 },
        { name: "Tests", weight: 40 },
        { name: "Final", weight: 30 },
      ],
    },
  });

  const updateCourseMutation = useMutation({
    mutationFn: async (data: z.infer<typeof editCourseSchema>) => {
      const { id, ...updateData } = data;
      return apiRequest("PUT", `/api/courses/${id}`, updateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      setEditingCourse(null);
      editCourseForm.reset();
      toast({
        title: "Course updated",
        description: "Course has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update course. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEditCourse = (course: Course) => {
    setEditingCourse(course);
    editCourseForm.reset({
      id: course.id,
      name: course.name,
      code: course.code,
      credits: course.credits,
    });
  };

  const onSubmitEdit = (data: z.infer<typeof editCourseSchema>) => {
    updateCourseMutation.mutate(data);
  };

  const createWeightSystemMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createWeightSystemSchema>) => {
      const { categories, ...systemData } = data;
      const systemResponse = await apiRequest("POST", "/api/weight-systems", systemData);
      const system = await systemResponse.json();
      
      // Create categories for the system
      for (const category of categories) {
        await apiRequest("POST", "/api/weight-categories", {
          ...category,
          weightSystemId: system.id,
        });
      }
      
      return system;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/weight-systems"] });
      setShowCreateWeightSystem(false);
      weightSystemForm.reset();
      toast({
        title: "Weight system created",
        description: "Weight system has been successfully created.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create weight system. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmitWeightSystem = (data: z.infer<typeof createWeightSystemSchema>) => {
    createWeightSystemMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Manage your preferences and course information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Theme Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                {theme === "dark" ? (
                  <Moon className="h-5 w-5" />
                ) : theme === "light" ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Monitor className="h-5 w-5" />
                )}
                Theme Preference
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Label htmlFor="theme-select">Choose your preferred theme</Label>
                <Select
                  value={theme}
                  onValueChange={(value: "light" | "dark" | "system") =>
                    setTheme(value)
                  }
                >
                  <SelectTrigger id="theme-select" data-testid="theme-select">
                    <SelectValue placeholder="Select theme" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light" data-testid="theme-light">
                      <div className="flex items-center gap-2">
                        <Sun className="h-4 w-4" />
                        Light
                      </div>
                    </SelectItem>
                    <SelectItem value="dark" data-testid="theme-dark">
                      <div className="flex items-center gap-2">
                        <Moon className="h-4 w-4" />
                        Dark
                      </div>
                    </SelectItem>
                    <SelectItem value="system" data-testid="theme-system">
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4" />
                        System
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Course Management */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Manage Courses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {editingCourse ? (
                  <Form {...editCourseForm}>
                    <form
                      onSubmit={editCourseForm.handleSubmit(onSubmitEdit)}
                      className="space-y-4"
                    >
                      <FormField
                        control={editCourseForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Course Name</FormLabel>
                            <FormControl>
                              <Input
                                data-testid="input-edit-course-name"
                                placeholder="e.g., Introduction to Psychology"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={editCourseForm.control}
                        name="code"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Course Code</FormLabel>
                            <FormControl>
                              <Input
                                data-testid="input-edit-course-code"
                                placeholder="e.g., PSY 101"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={editCourseForm.control}
                        name="credits"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Credits</FormLabel>
                            <FormControl>
                              <Input
                                data-testid="input-edit-course-credits"
                                type="number"
                                min="1"
                                max="10"
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value) || 0)
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          data-testid="button-save-course"
                          disabled={updateCourseMutation.isPending}
                        >
                          {updateCourseMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          data-testid="button-cancel-edit"
                          onClick={() => {
                            setEditingCourse(null);
                            editCourseForm.reset();
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </Form>
                ) : (
                  <div className="space-y-2">
                    {courses.length === 0 ? (
                      <p className="text-muted-foreground text-sm">
                        No courses available. Add some courses to manage them here.
                      </p>
                    ) : (
                      courses.map((course) => (
                        <div
                          key={course.id}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div>
                            <h4 className="font-medium">{course.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {course.code} • {course.credits} credits
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            data-testid={`button-edit-${course.id}`}
                            onClick={() => handleEditCourse(course)}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Weight System Management */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="h-5 w-5" />
                Grade Weight Systems
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {showCreateWeightSystem ? (
                  <Form {...weightSystemForm}>
                    <form
                      onSubmit={weightSystemForm.handleSubmit(onSubmitWeightSystem)}
                      className="space-y-4"
                    >
                      <FormField
                        control={weightSystemForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>System Name</FormLabel>
                            <FormControl>
                              <Input
                                data-testid="input-weight-system-name"
                                placeholder="e.g., Standard Grading"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={weightSystemForm.control}
                        name="courseId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Apply To</FormLabel>
                            <Select
                              onValueChange={(value) => field.onChange(value === "global" ? null : value)}
                              defaultValue={field.value || "global"}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="select-weight-system-scope">
                                  <SelectValue placeholder="Select scope" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="global">All Classes (Global)</SelectItem>
                                {courses.map((course) => (
                                  <SelectItem key={course.id} value={course.id}>
                                    {course.name} Only
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-3">
                        <Label>Weight Categories</Label>
                        {weightSystemForm.watch("categories").map((category, index) => (
                          <div key={index} className="flex gap-2 items-end">
                            <div className="flex-1">
                              <Input
                                data-testid={`input-category-name-${index}`}
                                placeholder="Category name"
                                value={category.name}
                                onChange={(e) => {
                                  const categories = weightSystemForm.getValues("categories");
                                  categories[index].name = e.target.value;
                                  weightSystemForm.setValue("categories", categories);
                                }}
                              />
                            </div>
                            <div className="w-20">
                              <Input
                                data-testid={`input-category-weight-${index}`}
                                type="number"
                                min="0"
                                max="100"
                                placeholder="Weight %"
                                value={category.weight}
                                onChange={(e) => {
                                  const categories = weightSystemForm.getValues("categories");
                                  categories[index].weight = parseInt(e.target.value) || 0;
                                  weightSystemForm.setValue("categories", categories);
                                }}
                              />
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              data-testid={`button-remove-category-${index}`}
                              onClick={() => {
                                const categories = weightSystemForm.getValues("categories");
                                categories.splice(index, 1);
                                weightSystemForm.setValue("categories", categories);
                              }}
                              disabled={weightSystemForm.watch("categories").length <= 1}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          data-testid="button-add-category"
                          onClick={() => {
                            const categories = weightSystemForm.getValues("categories");
                            categories.push({ name: "", weight: 0 });
                            weightSystemForm.setValue("categories", categories);
                          }}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Category
                        </Button>
                        
                        <div className="text-sm text-muted-foreground">
                          Total: {weightSystemForm.watch("categories").reduce((sum, cat) => sum + cat.weight, 0)}%
                          {weightSystemForm.watch("categories").reduce((sum, cat) => sum + cat.weight, 0) !== 100 && (
                            <span className="text-orange-500 ml-2">
                              (Should equal 100%)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          data-testid="button-save-weight-system"
                          disabled={createWeightSystemMutation.isPending}
                        >
                          {createWeightSystemMutation.isPending ? "Creating..." : "Create System"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          data-testid="button-cancel-weight-system"
                          onClick={() => {
                            setShowCreateWeightSystem(false);
                            weightSystemForm.reset();
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </Form>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="font-medium">Existing Weight Systems</h4>
                      <Button
                        variant="outline"
                        size="sm"
                        data-testid="button-create-weight-system"
                        onClick={() => setShowCreateWeightSystem(true)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Create System
                      </Button>
                    </div>
                    
                    {weightSystems.length === 0 ? (
                      <p className="text-muted-foreground text-sm">
                        No weight systems configured. Create one to organize your grading categories.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {weightSystems.map((system) => (
                          <div
                            key={system.id}
                            className="border rounded-lg p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <h5 className="font-medium">{system.name}</h5>
                                <p className="text-sm text-muted-foreground">
                                  {system.courseId 
                                    ? `Applied to: ${courses.find(c => c.id === system.courseId)?.name || 'Unknown Course'}`
                                    : 'Global (All Classes)'
                                  }
                                  {system.isActive && (
                                    <span className="ml-2 text-green-600">• Active</span>
                                  )}
                                </p>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                data-testid={`button-edit-weight-system-${system.id}`}
                                onClick={() => setEditingWeightSystem(system)}
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                            </div>
                            
                            {system.categories && system.categories.length > 0 && (
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                {system.categories.map((category) => (
                                  <div
                                    key={category.id}
                                    className="flex justify-between p-2 bg-muted rounded"
                                  >
                                    <span>{category.name}</span>
                                    <span className="font-medium">{category.weight}%</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}