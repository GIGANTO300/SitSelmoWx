import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Customer } from "@shared/schema";
import { Search, MessageCircle } from "lucide-react";

const platformColors = {
  facebook: "bg-blue-600",
  instagram: "bg-pink-500",
  tiktok: "bg-black",
  direct: "bg-gray-500",
};

export default function Customers() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: customers = [], isLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.socialHandle?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Header />
        <div className="p-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-bold">Customer Database</CardTitle>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search customers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-64"
                    data-testid="input-search-customers"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">Loading customers...</div>
              ) : filteredCustomers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {searchTerm 
                    ? "No customers found matching your search." 
                    : "No customers found. Customer data will appear here when orders are placed."}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Social Handle</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCustomers.map((customer) => (
                      <TableRow key={customer.id} data-testid={`row-customer-${customer.id}`}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>
                                {customer.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium" data-testid={`text-name-${customer.id}`}>
                                {customer.name}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell data-testid={`text-email-${customer.id}`}>
                          {customer.email || "N/A"}
                        </TableCell>
                        <TableCell data-testid={`text-phone-${customer.id}`}>
                          {customer.phone || "N/A"}
                        </TableCell>
                        <TableCell data-testid={`text-social-${customer.id}`}>
                          {customer.socialHandle || "N/A"}
                        </TableCell>
                        <TableCell data-testid={`text-platform-${customer.id}`}>
                          {customer.platform && (
                            <Badge 
                              variant="outline" 
                              className={`text-white ${platformColors[customer.platform as keyof typeof platformColors]}`}
                            >
                              {customer.platform}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell data-testid={`text-joined-${customer.id}`}>
                          {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : "N/A"}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Badge 
                              variant="outline" 
                              className="cursor-pointer hover:bg-muted"
                              data-testid={`button-message-${customer.id}`}
                            >
                              <MessageCircle className="h-3 w-3 mr-1" />
                              Message
                            </Badge>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
